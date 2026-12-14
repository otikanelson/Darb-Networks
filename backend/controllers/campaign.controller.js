const db = require("../models");
const multer = require('multer');
const cloudinary = require('cloudinary').v2;
const CampaignStatsService = require('../services/campaignStatsService');
const { sendError } = require("../utils/http");
const { getCampaignReadiness } = require('../utils/campaignReadiness');
const { findTagForUser } = require('./tag.controller');
const logger = console;

// Helper to build image URLs
const buildImageUrl = (url) => {
  if (!url) return null;
  if (url.startsWith('http')) return url;
  if (url.includes('cloudinary')) return url;
  return url.startsWith('/') ? url : `/${url}`;
};

// Standardized campaign card formatter
const formatCampaignCard = (campaign) => {
  if (!campaign) return null;

  const rawImage = campaign.main_image_url || campaign.coverImage || campaign.cover_image || campaign.image;
  // For campaigns without an image, return null (client will render blueprint cover)
  const processedImage = buildImageUrl(rawImage);

  // Founder Name Resolution  never use fake data
  const founderName = campaign.founder_name || campaign.fullName || campaign.founderName || campaign.founder?.fullName;

  // Compute daysLeft, endsAt, durationDays based on approved_at + duration_days
  let daysLeft = null;
  let endsAt = null;
  let durationDays = campaign.duration_days || campaign.durationDays || 90;

  if (campaign.approved_at) {
    const approvedDate = new Date(campaign.approved_at);
    const endDate = new Date(approvedDate.getTime() + durationDays * 24 * 60 * 60 * 1000);
    endsAt = endDate;

    const now = new Date();
    const msPerDay = 24 * 60 * 60 * 1000;
    daysLeft = Math.max(0, Math.ceil((endDate - now) / msPerDay));
  }

  return {
    id: campaign.id,
    title: campaign.title,
    subtitle: campaign.subtitle || '',
    description: campaign.description || '',
    category: campaign.category || '',
    location: campaign.location || '',
    country: campaign.country || 'Nigeria',

    // Amount & Progress Fields (Supports both camelCase & snake_case)
    targetAmount: parseFloat(campaign.target_amount || campaign.targetAmount || 0),
    target_amount: parseFloat(campaign.target_amount || campaign.targetAmount || 0),
    currentAmount: parseFloat(campaign.current_amount || campaign.currentAmount || campaign.raised || 0),
    current_amount: parseFloat(campaign.current_amount || campaign.currentAmount || campaign.raised || 0),
    minimumInvestment: parseFloat(campaign.minimum_investment || campaign.minimumInvestment || 0),
    maximumInvestment: campaign.maximum_investment ? parseFloat(campaign.maximum_investment) : null,

    status: campaign.status || 'draft',

    // Images (Supports both camelCase & snake_case)
    coverImage: processedImage,
    cover_image: processedImage,
    mainImageUrl: processedImage,
    main_image_url: processedImage,
    image: processedImage,

    daysLeft,
    endsAt,
    durationDays,
    viewsCount: campaign.view_count || campaign.viewCount || campaign.views_count || 0,
    adminComments: campaign.admin_comments || campaign.adminComments || null,
    createdAt: campaign.created_at || campaign.createdAt,
    submittedAt: campaign.submitted_at || campaign.submittedAt || null,
    approvedAt: campaign.approved_at || campaign.approvedAt || null,
    rejectedAt: campaign.rejected_at || campaign.rejectedAt || null,

    // Founder Details  never invent data
    fullName: founderName && founderName !== 'Anonymous' ? founderName : '',
    founder: {
      id: campaign.founder_id || campaign.founderId || campaign.founder?.id,
      fullName: founderName && founderName !== 'Anonymous' ? founderName : '',
      companyName: campaign.founder_company || campaign.companyName || campaign.founder?.companyName || '',
      profileImageUrl: buildImageUrl(campaign.founder_avatar || campaign.profileImageUrl || campaign.founder?.profileImageUrl)
    },
    isFeatured: !!(campaign.is_featured || campaign.isFeatured)
  };
};

// Cloudinary config
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

// Memory storage for file uploads
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('image/')) cb(null, true);
    else cb(new Error('Only image files are allowed!'), false);
  },
});

// Documents get their own uploader. They used to go through `upload` above, whose filter only
// allows images, so every PDF/Word upload threw "Only image files are allowed!" and became a 500.
// Vercel rejects request bodies over ~4.5 MB before our code runs, so cap documents at 4 MB here
// and in the editor, so founders get a clear message instead of a failed request.
const DOCUMENT_MAX_BYTES = 4 * 1024 * 1024;
const DOCUMENT_MIME_TYPES = [
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/vnd.ms-powerpoint',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  'text/plain',
  'text/csv',
];
const documentUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: DOCUMENT_MAX_BYTES },
  fileFilter: (req, file, cb) => {
    if (DOCUMENT_MIME_TYPES.includes(file.mimetype)) return cb(null, true);
    const err = new Error('Unsupported file type. Upload a PDF, Word, Excel, PowerPoint, TXT or CSV file.');
    err.status = 400;
    return cb(err, false);
  },
});

// Runs multer and turns its errors into a 400 with a readable message (instead of a 500)
const acceptDocument = (req, res, next) =>
  documentUpload.single('documentFile')(req, res, (err) => {
    if (!err) return next();
    const message = err.code === 'LIMIT_FILE_SIZE'
      ? 'File is too large. Documents can be up to 4 MB.'
      : err.message || 'Could not read the uploaded file.';
    return res.status(400).send({ success: false, message });
  });

// ================= PUBLIC RETRIEVAL & DISCOVERY =================

const getFeaturedCampaigns = async (req, res) => {
  try {
    const limit = Math.min(parseInt(req.query.limit, 10) || 6, 20);
    const country = typeof req.query.country === 'string' ? req.query.country.trim() : '';

    // With ?country=Ghana: live campaigns that OPERATE in that country (campaigns.country, not
    // where the founder is from). Featured ones first, then the rest, so a country with no
    // featured campaigns still shows what's live there.
    if (country) {
      const rows = await db.sequelize.query(
        `SELECT 
           c.*, 
           COALESCE(u.fullName, '') AS founder_name, 
           COALESCE(u.companyName, '') AS founder_company, 
           u.profileImageUrl AS founder_avatar,
           ROUND((c.current_amount / NULLIF(c.target_amount, 0)) * 100, 2) AS progress_percentage
         FROM campaigns c
         JOIN users u ON c.founder_id = u.id
         WHERE c.status = 'approved' AND c.country = ?
         ORDER BY c.is_featured DESC, c.view_count DESC, c.current_amount DESC
         LIMIT ?`,
        { replacements: [country, limit], type: db.sequelize.QueryTypes.SELECT }
      );
      return res.status(200).json({ success: true, data: rows.map(formatCampaignCard) });
    }

    const featuredCampaigns = await db.sequelize.query(
      `SELECT 
         c.*, 
         COALESCE(u.fullName, '') AS founder_name, 
         COALESCE(u.companyName, '') AS founder_company, 
         u.profileImageUrl AS founder_avatar,
         ROUND((c.current_amount / NULLIF(c.target_amount, 0)) * 100, 2) AS progress_percentage
       FROM campaigns c
       JOIN users u ON c.founder_id = u.id
       WHERE c.status = 'approved' AND c.is_featured = TRUE
       ORDER BY c.view_count DESC, c.current_amount DESC
       LIMIT ?`,
      {
        replacements: [limit],
        type: db.sequelize.QueryTypes.SELECT
      }
    );

    return res.status(200).json({
      success: true,
      data: featuredCampaigns.map(formatCampaignCard)
    });
  } catch (error) {
    console.error(" Error in getFeaturedCampaigns:", error);
    return res.status(500).json({
      success: false,
      message: "Error fetching featured campaigns"
    });
  }
};

// Get recent campaigns
const getRecentCampaigns = async (req, res) => {
  try {
    const limit = parseInt(req.query.limit, 10) || 6;

    const recentRaw = await db.sequelize.query(
      `SELECT c.*, u.fullName as founder_name, u.companyName as founder_company, u.profileImageUrl as founder_avatar
       FROM campaigns c
       JOIN users u ON c.founder_id = u.id
       WHERE c.status = 'approved'
       ORDER BY c.createdAt DESC
       LIMIT ?`,
      { replacements: [limit], type: db.sequelize.QueryTypes.SELECT }
    );

    res.status(200).send({
      success: true,
      data: recentRaw.map(formatCampaignCard)
    });
  } catch (error) {
    res.status(500).send({ success: false, message: 'Error fetching recent campaigns' });
  }
};

// Search campaigns
const searchCampaigns = async (req, res) => {
  try {
    const { q, category } = req.query;
    let querySql = `
      SELECT c.*, u.fullName as founder_name, u.companyName as founder_company, u.profileImageUrl as founder_avatar
      FROM campaigns c
      JOIN users u ON c.founder_id = u.id
      WHERE c.status = 'approved'
    `;
    const replacements = [];

    if (q) {
      querySql += ` AND (c.title LIKE ? OR c.description LIKE ? OR c.location LIKE ?)`;
      const term = `%${q}%`;
      replacements.push(term, term, term);
    }

    if (category && category !== 'all') {
      querySql += ` AND c.category = ?`;
      replacements.push(category);
    }

    querySql += ` ORDER BY c.createdAt DESC LIMIT 20`;

    const resultsRaw = await db.sequelize.query(querySql, {
      replacements,
      type: db.sequelize.QueryTypes.SELECT
    });

    res.status(200).send({
      success: true,
      data: resultsRaw.map(formatCampaignCard)
    });
  } catch (error) {
    res.status(500).send({ success: false, message: 'Error searching campaigns' });
  }
};

// Get all approved public campaigns (Safe Raw SQL implementation)
const getAllCampaigns = async (req, res) => {
  try {
    console.log(" Fetching all campaigns...");
    const { category, search } = req.query;

    let querySql = `
      SELECT 
        c.*, 
        u.fullName AS founder_name, 
        u.companyName AS founder_company, 
        u.profileImageUrl AS founder_avatar
      FROM campaigns c
      LEFT JOIN users u ON c.founder_id = u.id
      WHERE c.status = 'approved'
    `;

    const replacements = [];

    if (category) {
      querySql += ` AND c.category = ?`;
      replacements.push(category);
    }

    if (search) {
      querySql += ` AND (c.title LIKE ? OR c.description LIKE ?)`;
      replacements.push(`%${search}%`, `%${search}%`);
    }

    querySql += ` ORDER BY c.createdAt DESC`;

    console.log(" Executing query...");
    const rawCampaigns = await db.sequelize.query(querySql, {
      replacements,
      type: db.sequelize.QueryTypes.SELECT
    });

    console.log(" Query successful, found", rawCampaigns.length, "campaigns");
    const formattedCampaigns = rawCampaigns.map(formatCampaignCard);

    return res.status(200).json({
      success: true,
      count: formattedCampaigns.length,
      data: formattedCampaigns,
      campaigns: formattedCampaigns
    });

  } catch (error) {
    console.error(' Error in getAllCampaigns:', error.message);
    console.error('Stack:', error.stack);
    return res.status(500).json({
      success: false,
      message: 'Failed to retrieve campaigns',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// Get single campaign details
const getCampaignById = async (req, res) => {
  try {
    const { id } = req.params;
    const currentUserId = req.userId || null;

    const [campaign] = await db.sequelize.query(
      `SELECT c.*, u.fullName as founder_name, u.companyName as founder_company, u.profileImageUrl as founder_avatar
       FROM campaigns c
       JOIN users u ON c.founder_id = u.id
       WHERE c.id = ?`,
      { replacements: [id], type: db.sequelize.QueryTypes.SELECT }
    );

    if (!campaign) {
      return res.status(404).send({ success: false, message: 'Campaign not found' });
    }

    // Check authorization for unapproved campaigns
    if (campaign.status !== 'approved') {
      // Only founder or admin can view unapproved campaigns
      if (!currentUserId) {
        return res.status(404).send({ success: false, message: 'Campaign not found' });
      }

      const [user] = await db.sequelize.query(
        'SELECT userType FROM users WHERE id = ?',
        { replacements: [currentUserId], type: db.sequelize.QueryTypes.SELECT }
      );

      if (campaign.founder_id !== currentUserId && user?.userType !== 'admin') {
        return res.status(404).send({ success: false, message: 'Campaign not found' });
      }
    }

    const milestones = await db.sequelize.query(
      'SELECT * FROM campaign_milestones WHERE campaign_id = ? ORDER BY order_index ASC',
      { replacements: [id], type: db.sequelize.QueryTypes.SELECT }
    );

    // Normalize milestones to camelCase before returning
    const normalizedMilestones = milestones.map(m => ({
      id: m.id,
      campaignId: m.campaign_id,
      title: m.title,
      description: m.description,
      amount: parseFloat(m.target_amount || 0),
      targetAmount: parseFloat(m.target_amount || 0),
      currentAmount: parseFloat(m.current_amount || 0),
      orderIndex: m.order_index,
      order_index: m.order_index,
      targetDate: m.target_date,
      target_date: m.target_date,
      status: m.status,
      completedAt: m.completed_at || null,
      createdAt: m.createdAt,
      updatedAt: m.updatedAt
    }));

    const galleryImages = await db.sequelize.query(
      'SELECT id, image_url, image_type, order_index FROM campaign_images WHERE campaign_id = ? ORDER BY order_index ASC',
      { replacements: [id], type: db.sequelize.QueryTypes.SELECT }
    );

    // The caller's own private tag (null if none / signed out)
    const myTag = await findTagForUser(currentUserId, id);

    // Get investor count - must not break the page if investments table differs
    let investorCount = 0;
    try {
      const [row] = await db.sequelize.query(
        `SELECT COUNT(DISTINCT investor_id) AS investor_count
         FROM investments
         WHERE campaign_id = ? AND payment_status = 'completed'`,
        { replacements: [id], type: db.sequelize.QueryTypes.SELECT }
      );
      investorCount = Number(row?.investor_count) || 0;
    } catch (e) {
      logger.warn('Investor count failed:', e.message);
    }

    // Funding activity for the campaign page. Investors are NEVER named here:
    // amounts and times only, so backing a startup stays private.
    let fundingActivity = { recent: [], last24h: 0, topAmount: 0, firstAt: null };
    try {
      const recent = await db.sequelize.query(
        `SELECT amount, investment_date FROM investments
         WHERE campaign_id = ? AND payment_status = 'completed'
         ORDER BY investment_date DESC LIMIT 5`,
        { replacements: [id], type: db.sequelize.QueryTypes.SELECT }
      );
      const [agg] = await db.sequelize.query(
        `SELECT MAX(amount) AS top_amount, MIN(investment_date) AS first_at,
                SUM(investment_date >= DATE_SUB(NOW(), INTERVAL 1 DAY)) AS last_24h
         FROM investments WHERE campaign_id = ? AND payment_status = 'completed'`,
        { replacements: [id], type: db.sequelize.QueryTypes.SELECT }
      );
      fundingActivity = {
        recent: recent.map((r) => ({ amount: Number(r.amount) || 0, at: r.investment_date })),
        last24h: Number(agg?.last_24h) || 0,
        topAmount: Number(agg?.top_amount) || 0,
        firstAt: agg?.first_at || null,
      };
    } catch (e) {
      logger.warn('Funding activity failed:', e.message);
    }

    const formatted = formatCampaignCard(campaign);

    // Add isOwner flag and readiness object
    const isOwner = !!currentUserId && currentUserId === campaign.founder_id;
    const readiness = getCampaignReadiness({ ...campaign, milestones: normalizedMilestones });

    res.status(200).send({
      success: true,
      data: {
        ...formatted,
        isOwner,
        readiness,
        investorCount,
        fundingActivity,
        problemStatement: campaign.problem_statement,
        solution: campaign.solution,
        businessPlan: campaign.business_plan,
        marketAnalysis: campaign.market_analysis,
        competitiveAdvantage: campaign.competitive_advantage,
        financialProjections: campaign.financial_projections,
        teamInformation: campaign.team_information,
        risksAndChallenges: campaign.risks_and_challenges,
        videoUrl: campaign.video_url,
        documents: campaign.documents ? (typeof campaign.documents === 'string' ? JSON.parse(campaign.documents) : campaign.documents) : [],
        milestones: normalizedMilestones,
        galleryImages: galleryImages.map(img => ({ ...img, image_url: buildImageUrl(img.image_url) })),
        myTag
      }
    });
  } catch (error) {
    logger.error('Error in getCampaignById:', error);
    res.status(500).send({ success: false, message: 'Error retrieving campaign' });
  }
};

// Get related campaigns (same category, exclude current)
const getRelatedCampaigns = async (req, res) => {
  try {
    const { id } = req.params;

    const [current] = await db.sequelize.query(
      'SELECT category FROM campaigns WHERE id = ?',
      { replacements: [id], type: db.sequelize.QueryTypes.SELECT }
    );

    if (!current) {
      return res.status(404).send({ success: false, message: 'Campaign not found' });
    }

    const relatedRaw = await db.sequelize.query(
      `SELECT c.*, u.fullName as founder_name, u.companyName as founder_company, u.profileImageUrl as founder_avatar
       FROM campaigns c
       JOIN users u ON c.founder_id = u.id
       WHERE c.category = ? AND c.id != ? AND c.status = 'approved'
       ORDER BY c.createdAt DESC
       LIMIT 4`,
      { replacements: [current.category, id], type: db.sequelize.QueryTypes.SELECT }
    );

    res.status(200).send({
      success: true,
      data: relatedRaw.map(formatCampaignCard)
    });
  } catch (error) {
    res.status(500).send({ success: false, message: 'Error fetching related campaigns' });
  }
};

// ================= USER-SPECIFIC CAMPAIGN ROUTES =================

// Get campaigns created by logged-in founder
const getMyCampaigns = async (req, res) => {
  try {
    const founderId = req.userId;

    const campaignsRaw = await db.sequelize.query(
      `SELECT c.*, 
              u.fullName as founder_name, 
              u.companyName as founder_company, 
              u.profileImageUrl as founder_avatar,
              (SELECT COUNT(*) FROM campaign_milestones m WHERE m.campaign_id = c.id AND m.title <> '') AS milestone_count
       FROM campaigns c 
       JOIN users u ON c.founder_id = u.id 
       WHERE c.founder_id = ? 
       ORDER BY c.createdAt DESC`,
      { replacements: [founderId], type: db.sequelize.QueryTypes.SELECT }
    );

    const formatted = campaignsRaw.map(row => {
      const card = formatCampaignCard(row);
      const readiness = getCampaignReadiness(row);
      return { ...card, readiness: { percent: readiness.percent } };
    });

    res.status(200).send({
      success: true,
      data: {
        all: formatted,
        drafts: formatted.filter(c => c.status === 'draft'),
        submitted: formatted.filter(c => c.status === 'submitted'),
        approved: formatted.filter(c => c.status === 'approved'),
        rejected: formatted.filter(c => c.status === 'rejected')
      }
    });
  } catch (error) {
    res.status(500).send({ success: false, message: 'Error fetching campaigns' });
  }
};

// Get campaigns viewed by logged-in user
const getViewedCampaigns = async (req, res) => {
  try {
    const userId = req.userId;

    // If no userId, return empty array
    if (!userId) {
      return res.status(200).send({
        success: true,
        data: []
      });
    }

    const viewedRaw = await db.sequelize.query(
      `SELECT c.*, u.fullName as founder_name, u.companyName as founder_company, u.profileImageUrl as founder_avatar, MAX(cv.viewed_at) as last_viewed
       FROM campaign_views cv
       JOIN campaigns c ON cv.campaign_id = c.id
       JOIN users u ON c.founder_id = u.id
       WHERE cv.user_id = ?
       GROUP BY c.id, u.id
       ORDER BY last_viewed DESC
       LIMIT 20`,
      { replacements: [userId], type: db.sequelize.QueryTypes.SELECT }
    );

    res.status(200).send({
      success: true,
      data: viewedRaw.map(formatCampaignCard)
    });
  } catch (error) {
    res.status(500).send({ success: false, message: 'Error fetching viewed campaigns' });
  }
};

// Get user's funded campaigns
const getFundedCampaigns = async (req, res) => {
  try {
    const userId = req.userId;

    // If no userId, return empty array
    if (!userId) {
      return res.status(200).send({
        success: true,
        data: []
      });
    }

    const fundedRaw = await db.sequelize.query(
      `SELECT c.*, u.fullName as founder_name, u.companyName as founder_company, u.profileImageUrl as founder_avatar, MAX(inv.investment_date) as last_invested
       FROM investments inv
       JOIN campaigns c ON inv.campaign_id = c.id
       JOIN users u ON c.founder_id = u.id
       WHERE inv.investor_id = ? AND inv.payment_status = 'completed'
       GROUP BY c.id, u.id
       ORDER BY last_invested DESC`,
      { replacements: [userId], type: db.sequelize.QueryTypes.SELECT }
    ).catch((e) => { logger.warn('Funded query failed:', e.message); return []; });

    res.status(200).send({
      success: true,
      data: fundedRaw.map(formatCampaignCard)
    });
  } catch (error) {
    res.status(500).send({ success: false, message: 'Error fetching funded campaigns' });
  }
};

// Combined endpoint for batch loading on My Campaigns page
const getAllMyCampaignsData = async (req, res) => {
  try {
    const userId = req.userId;

    const createdRaw = await db.sequelize.query(
      `SELECT c.*, u.fullName as founder_name, u.companyName as founder_company, u.profileImageUrl as founder_avatar
       FROM campaigns c
       JOIN users u ON c.founder_id = u.id
       WHERE c.founder_id = ?
       ORDER BY c.createdAt DESC`,
      { replacements: [userId], type: db.sequelize.QueryTypes.SELECT }
    );
    const formattedCreated = createdRaw.map(formatCampaignCard);

    const viewedRaw = await db.sequelize.query(
      `SELECT c.*, u.fullName as founder_name, u.companyName as founder_company, u.profileImageUrl as founder_avatar, MAX(cv.viewed_at) as last_viewed
       FROM campaign_views cv
       JOIN campaigns c ON cv.campaign_id = c.id
       JOIN users u ON c.founder_id = u.id
       WHERE cv.user_id = ?
       GROUP BY c.id, u.id
       ORDER BY last_viewed DESC
       LIMIT 20`,
      { replacements: [userId], type: db.sequelize.QueryTypes.SELECT }
    );

    const fundedRaw = await db.sequelize.query(
      `SELECT c.*, u.fullName as founder_name, u.companyName as founder_company, u.profileImageUrl as founder_avatar, MAX(inv.investment_date) as last_invested
       FROM investments inv
       JOIN campaigns c ON inv.campaign_id = c.id
       JOIN users u ON c.founder_id = u.id
       WHERE inv.investor_id = ? AND inv.payment_status = 'completed'
       GROUP BY c.id, u.id
       ORDER BY last_invested DESC`,
      { replacements: [userId], type: db.sequelize.QueryTypes.SELECT }
    ).catch((e) => { logger.warn('Funded query failed:', e.message); return []; });

    res.status(200).send({
      success: true,
      data: {
        created: {
          all: formattedCreated,
          drafts: formattedCreated.filter(c => c.status === 'draft'),
          submitted: formattedCreated.filter(c => c.status === 'submitted'),
          approved: formattedCreated.filter(c => c.status === 'approved'),
          rejected: formattedCreated.filter(c => c.status === 'rejected')
        },
        viewed: viewedRaw.map(formatCampaignCard),
        funded: fundedRaw.map(formatCampaignCard)
      }
    });
  } catch (error) {
    res.status(500).send({ success: false, message: 'Error fetching aggregated my-campaigns data' });
  }
};

// ================= CAMPAIGN CRUD & EDITING =================

// Create new campaign
const createCampaign = async (req, res) => {
  const transaction = await db.sequelize.transaction();
  try {
    const founderId = req.userId;
    const { validateCampaign } = require('../validators/campaign.validator');
    const { sanitizeCampaignData } = require('../utils/sanitizer');

    const [userCheck] = await db.sequelize.query(
      'SELECT id, email, fullName, userType FROM users WHERE id = ?',
      { replacements: [founderId], type: db.sequelize.QueryTypes.SELECT }
    );

    if (!userCheck) {
      await transaction.rollback();
      return res.status(404).send({ success: false, message: 'User not found' });
    }

    if (userCheck.userType !== 'founder') {
      await transaction.rollback();
      return res.status(403).send({ success: false, message: 'Only founders can create campaigns' });
    }

    const isDraftBool = req.body.isDraft === true || req.body.isDraft === 'true';

    // Check email verification for submission (not required for drafts)
    // If unverified and trying to submit, force save as draft and return error
    let emailNotVerifiedError = null;
    if (!isDraftBool && !req.emailVerified) {
      emailNotVerifiedError = true;
      req.body.isDraft = true; // Force save as draft
    }

    // Validate campaign data
    const validation = validateCampaign(req.body, isDraftBool);
    if (!validation.isValid) {
      await transaction.rollback();
      console.error('[CAMPAIGN_VALIDATION_ERROR] isDraft:', isDraftBool);
      console.error('[CAMPAIGN_VALIDATION_ERROR] Errors:', JSON.stringify(validation.errors, null, 2));
      console.error('[CAMPAIGN_VALIDATION_ERROR] Fields received:', Object.keys(req.body).join(', '));
      console.error('[CAMPAIGN_VALIDATION_ERROR] Required fields - title:', req.body.title ? 'YES' : 'NO', 'category:', req.body.category ? 'YES' : 'NO', 'location:', req.body.location ? 'YES' : 'NO', 'country:', req.body.country ? 'YES' : 'NO', 'description:', req.body.description ? 'YES (len:' + (req.body.description?.length || 0) + ')' : 'NO');
      return res.status(400).send({
        success: false,
        message: 'Validation failed',
        errors: validation.errors
      });
    }

    // Sanitize rich-text fields
    const sanitized = sanitizeCampaignData(req.body);

    const {
      title, description, category, location, country,
      targetAmount, minimumInvestment, maximumInvestment,
      problemStatement, solution, businessPlan, marketAnalysis,
      competitiveAdvantage, financialProjections, teamInformation,
      risksAndChallenges, videoUrl, endDate, durationDays, documents
    } = sanitized;

    const status = isDraftBool ? 'draft' : 'submitted';
    const submittedAt = isDraftBool ? null : new Date();

    const documentsJson = documents && Array.isArray(documents) && documents.length > 0
      ? JSON.stringify(documents)
      : null;

    const values = [
      title || '', description || '', category || '', location || '', country || 'Nigeria',
      parseFloat(targetAmount) || 0,
      parseFloat(String(minimumInvestment || '').replace(/,/g, '')) || 0,
      maximumInvestment ? parseFloat(String(maximumInvestment).replace(/,/g, '')) : null,
      problemStatement || '', solution || '', businessPlan || '', marketAnalysis || '',
      competitiveAdvantage || '', financialProjections || '', teamInformation || '',
      risksAndChallenges || '', videoUrl || '', documentsJson, endDate || null,
      durationDays ? parseInt(durationDays) : 90, founderId, status, submittedAt
    ];

    const [result] = await db.sequelize.query(
      `INSERT INTO campaigns 
       (title, description, category, location, country, target_amount, minimum_investment, maximum_investment,
        problem_statement, solution, business_plan, market_analysis, competitive_advantage,
        financial_projections, team_information, risks_and_challenges,
        video_url, documents, end_date, duration_days, founder_id, status, submitted_at) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      { replacements: values, type: db.sequelize.QueryTypes.INSERT, transaction }
    );

    const campaignId = result;

    // Insert milestones within the same transaction
    if (Array.isArray(sanitized.milestones) && sanitized.milestones.length > 0) {
      for (let i = 0; i < sanitized.milestones.length; i++) {
        const m = sanitized.milestones[i];
        if (!m.title?.trim()) continue;
        await db.sequelize.query(
          `INSERT INTO campaign_milestones (campaign_id, title, description, target_amount, order_index, target_date)
           VALUES (?, ?, ?, ?, ?, ?)`,
          {
            replacements: [
              campaignId, m.title.trim(), m.description?.trim() || '',
              parseFloat(String(m.amount || 0).replace(/,/g, '')) || 0,
              i, m.targetDate || null,
            ],
            type: db.sequelize.QueryTypes.INSERT,
            transaction
          }
        );
      }
    }

    await transaction.commit();

    const [campaign] = await db.sequelize.query(
      `SELECT c.*, u.fullName as founder_name, u.email as founder_email
       FROM campaigns c 
       JOIN users u ON c.founder_id = u.id 
       WHERE c.id = ?`,
      { replacements: [campaignId], type: db.sequelize.QueryTypes.SELECT }
    );

    // If email verification was required but not met, return 403 after saving as draft
    if (emailNotVerifiedError) {
      return res.status(403).send({
        success: false,
        code: "EMAIL_NOT_VERIFIED",
        message: "Verify your email to submit this campaign. Your draft has been saved.",
        data: formatCampaignCard(campaign)
      });
    }

    res.status(201).send({
      success: true,
      message: isDraftBool ? 'Campaign saved as draft' : 'Campaign submitted for approval',
      data: formatCampaignCard(campaign)
    });
  } catch (error) {
    await transaction.rollback();
    logger.error('Error creating campaign:', error);
    res.status(500).send({ success: false, message: 'Error creating campaign' });
  }
};

// Upload campaign image
const uploadCampaignImage = [
  upload.single('campaignImage'),
  async (req, res) => {
    try {
      const { campaignId } = req.params;
      const founderId = req.userId;
      const { isGallery } = req.query;

      if (!req.file) {
        return res.status(400).send({ success: false, message: 'No image file provided' });
      }

      const [campaign] = await db.sequelize.query(
        'SELECT id, founder_id, status FROM campaigns WHERE id = ?',
        { replacements: [campaignId], type: db.sequelize.QueryTypes.SELECT }
      );

      if (!campaign) {
        return res.status(404).send({ success: false, message: 'Campaign not found' });
      }

      const [user] = await db.sequelize.query(
        'SELECT userType FROM users WHERE id = ?',
        { replacements: [founderId], type: db.sequelize.QueryTypes.SELECT }
      );

      if (campaign.founder_id !== founderId && user.userType !== 'admin') {
        return res.status(403).send({ success: false, message: 'Unauthorized to upload image for this campaign' });
      }

      const uploadResult = await new Promise((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream(
          { folder: 'darb/campaigns', resource_type: 'image' },
          (error, result) => { if (error) reject(error); else resolve(result); }
        );
        stream.end(req.file.buffer);
      });
      const imageUrl = uploadResult.secure_url;

      if (isGallery === 'true') {
        const [maxOrder] = await db.sequelize.query(
          'SELECT COALESCE(MAX(order_index), -1) as max_order FROM campaign_images WHERE campaign_id = ?',
          { replacements: [campaignId], type: db.sequelize.QueryTypes.SELECT }
        );
        const orderIndex = (maxOrder?.max_order ?? -1) + 1;

        await db.sequelize.query(
          `INSERT INTO campaign_images (campaign_id, image_url, image_type, filename, order_index)
           VALUES (?, ?, 'gallery', ?, ?)`,
          { replacements: [campaignId, imageUrl, req.file.originalname, orderIndex], type: db.sequelize.QueryTypes.INSERT }
        );
      } else {
        await db.sequelize.query(
          'UPDATE campaigns SET main_image_url = ? WHERE id = ?',
          { replacements: [imageUrl, campaignId], type: db.sequelize.QueryTypes.UPDATE }
        );
      }

      res.status(200).send({
        success: true,
        message: 'Image uploaded successfully',
        data: { imageUrl, campaignId, isGallery: isGallery === 'true' }
      });
    } catch (error) {
      res.status(500).send({ success: false, message: 'Error uploading image' });
    }
  }
];

// Upload campaign document
const uploadCampaignDocument = [
  acceptDocument,
  async (req, res) => {
    try {
      const { campaignId } = req.params;
      const founderId = req.userId;
      const { documentIndex } = req.body;

      if (!req.file) {
        return res.status(400).send({ success: false, message: 'No document file provided' });
      }

      const [campaign] = await db.sequelize.query(
        'SELECT id, founder_id, documents FROM campaigns WHERE id = ?',
        { replacements: [campaignId], type: db.sequelize.QueryTypes.SELECT }
      );

      if (!campaign) {
        return res.status(404).send({ success: false, message: 'Campaign not found' });
      }

      const [user] = await db.sequelize.query(
        'SELECT userType FROM users WHERE id = ?',
        { replacements: [founderId], type: db.sequelize.QueryTypes.SELECT }
      );

      if (campaign.founder_id !== founderId && user.userType !== 'admin') {
        return res.status(403).send({ success: false, message: 'Unauthorized to upload document for this campaign' });
      }

      // Upload to Cloudinary
      const uploadResult = await new Promise((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream(
          {
            folder: 'darb/campaigns/documents',
            // 'raw', not 'auto': as 'auto' a PDF becomes an image asset, and Cloudinary blocks
            // PDF delivery by default, so the link would 401 for investors.
            resource_type: 'raw',
            use_filename: true,
            unique_filename: true, // raw public_ids keep the extension (pitch_x1y2.pdf)
          },
          (error, result) => { if (error) reject(error); else resolve(result); }
        );
        stream.end(req.file.buffer);
      });

      const documentUrl = uploadResult.secure_url;

      // Parse existing documents
      let documents = [];
      if (campaign.documents) {
        try {
          documents = typeof campaign.documents === 'string'
            ? JSON.parse(campaign.documents)
            : campaign.documents;
        } catch (e) {
          documents = [];
        }
      }

      // Update the specific document with the URL (if documentIndex provided)
      if (documentIndex !== undefined && documentIndex !== null) {
        const idx = parseInt(documentIndex);
        if (documents[idx]) {
          documents[idx].url = documentUrl;
          documents[idx].size = req.file.size;
          documents[idx].filename = req.file.originalname;
        } else {
          // The editor uploads as soon as a file is picked, which can be before the next
          // auto-save has stored the entry. Create it instead of dropping the upload.
          documents[idx] = {
            type: 'file',
            name: String(req.body.documentName || req.file.originalname).slice(0, 100),
            url: documentUrl,
            size: req.file.size,
            filename: req.file.originalname,
            uploadedAt: new Date().toISOString(),
          };
          documents = documents.filter(Boolean);
        }
      }

      // Save updated documents to database
      await db.sequelize.query(
        'UPDATE campaigns SET documents = ? WHERE id = ?',
        {
          replacements: [JSON.stringify(documents), campaignId],
          type: db.sequelize.QueryTypes.UPDATE
        }
      );

      res.status(200).send({
        success: true,
        message: 'Document uploaded successfully',
        data: {
          documentUrl,
          campaignId,
          documentIndex,
          document: documents[documentIndex] || {}
        }
      });
    } catch (error) {
      console.error('Error uploading document:', error);
      res.status(500).send({ success: false, message: error?.message ? `Upload failed: ${error.message}` : 'Error uploading document' });
    }
  }
];

// Get campaign specifically formatted for edit screen
const getCampaignForEdit = async (req, res) => {
  try {
    const { id } = req.params;
    const founderId = req.userId;

    const [campaign] = await db.sequelize.query(
      'SELECT * FROM campaigns WHERE id = ? AND founder_id = ?',
      { replacements: [id, founderId], type: db.sequelize.QueryTypes.SELECT }
    );

    if (!campaign) {
      return res.status(404).send({ success: false, message: 'Campaign not found or unauthorized' });
    }

    if (!['draft', 'rejected'].includes(campaign.status)) {
      return res.status(400).send({ success: false, message: 'Only draft or rejected campaigns can be edited' });
    }

    const milestones = await db.sequelize.query(
      'SELECT * FROM campaign_milestones WHERE campaign_id = ? ORDER BY order_index ASC',
      { replacements: [id], type: db.sequelize.QueryTypes.SELECT }
    );

    const readiness = getCampaignReadiness({ ...campaign, milestones });

    res.status(200).send({
      success: true,
      data: {
        ...formatCampaignCard(campaign),
        readiness,
        problemStatement: campaign.problem_statement,
        solution: campaign.solution,
        businessPlan: campaign.business_plan,
        marketAnalysis: campaign.market_analysis,
        competitiveAdvantage: campaign.competitive_advantage,
        financialProjections: campaign.financial_projections,
        teamInformation: campaign.team_information,
        risksAndChallenges: campaign.risks_and_challenges,
        videoUrl: campaign.video_url,
        documents: campaign.documents ? (typeof campaign.documents === 'string' ? JSON.parse(campaign.documents) : campaign.documents) : [],
        milestones
      }
    });
  } catch (error) {
    res.status(500).send({ success: false, message: 'Error retrieving campaign for edit' });
  }
};

// Update campaign
const updateCampaign = async (req, res) => {
  const transaction = await db.sequelize.transaction();
  try {
    const { id } = req.params;
    const founderId = req.userId;
    const updateData = req.body;
    const { validateCampaign } = require('../validators/campaign.validator');
    const { sanitizeCampaignData } = require('../utils/sanitizer');

    const [campaign] = await db.sequelize.query(
      'SELECT id, founder_id, status, country, main_image_url FROM campaigns WHERE id = ? AND founder_id = ?',
      { replacements: [id, founderId], type: db.sequelize.QueryTypes.SELECT }
    );

    if (!campaign) {
      await transaction.rollback();
      return res.status(404).send({ success: false, message: 'Campaign not found or unauthorized' });
    }

    if (!['draft', 'rejected'].includes(campaign.status)) {
      await transaction.rollback();
      return res.status(400).send({ success: false, message: 'Cannot edit approved campaigns' });
    }

    const isDraftBool = updateData.isDraft === true || updateData.isDraft === 'true';

    // Check email verification for submission (not required for drafts)
    // If unverified and trying to submit, force save as draft and return error
    let emailNotVerifiedError = null;
    if (!isDraftBool && !req.emailVerified) {
      emailNotVerifiedError = true;
      updateData.isDraft = true; // Force save as draft
    }

    // Validate campaign data.
    // Some fields aren't sent by the editor but already live on the row: the cover image is
    // uploaded separately, and country defaults to Nigeria at creation. Validate against those
    // stored values so a submission isn't rejected for "missing" data the campaign already has.
    const validation = validateCampaign(
      {
        ...updateData,
        country: updateData.country || campaign.country || 'Nigeria',
        mainImageUrl: updateData.mainImageUrl || campaign.main_image_url || null,
      },
      isDraftBool
    );
    if (!validation.isValid) {
      await transaction.rollback();
      return res.status(400).send({
        success: false,
        message: 'Validation failed',
        errors: validation.errors
      });
    }

    // Sanitize rich-text fields
    const sanitized = sanitizeCampaignData(updateData);

    const newStatus = isDraftBool ? 'draft' : 'submitted';
    const submittedAt = isDraftBool ? null : new Date();

    const updates = [];
    const values = [];

    const fieldMappings = {
      title: 'title',
      description: 'description',
      category: 'category',
      location: 'location',
      country: 'country',
      targetAmount: 'target_amount',
      minimumInvestment: 'minimum_investment',
      maximumInvestment: 'maximum_investment',
      problemStatement: 'problem_statement',
      solution: 'solution',
      businessPlan: 'business_plan',
      marketAnalysis: 'market_analysis',
      competitiveAdvantage: 'competitive_advantage',
      financialProjections: 'financial_projections',
      teamInformation: 'team_information',
      risksAndChallenges: 'risks_and_challenges',
      videoUrl: 'video_url',
      endDate: 'end_date',
      durationDays: 'duration_days',
    };

    if (sanitized.documents !== undefined) {
      updates.push('documents = ?');
      const documentsJson = sanitized.documents && Array.isArray(sanitized.documents) && sanitized.documents.length > 0
        ? JSON.stringify(sanitized.documents)
        : null;
      values.push(documentsJson);
    }

    const numericFields = ['targetAmount', 'minimumInvestment', 'maximumInvestment', 'durationDays'];
    const nullableDateFields = ['endDate'];

    Object.entries(fieldMappings).forEach(([frontendField, dbField]) => {
      if (sanitized[frontendField] === undefined) return;

      let shouldSkip = false;
      if (isDraftBool) {
        const value = sanitized[frontendField];
        if (numericFields.includes(frontendField)) {
          const parsed = parseFloat(String(value || '').replace(/,/g, ''));
          if (!parsed || parsed === 0 || isNaN(parsed)) shouldSkip = true;
        }
        if (!shouldSkip && !numericFields.includes(frontendField) && !nullableDateFields.includes(frontendField)) {
          if (value === '' || value === null) shouldSkip = true;
        }
        if (!shouldSkip && nullableDateFields.includes(frontendField)) {
          if (!value || value === '') shouldSkip = true;
        }
      }

      if (shouldSkip) return;

      updates.push(`${dbField} = ?`);
      if (numericFields.includes(frontendField)) {
        const parsed = parseFloat(String(sanitized[frontendField] || '').replace(/,/g, ''));
        values.push(isNaN(parsed) ? null : parsed);
      } else if (nullableDateFields.includes(frontendField)) {
        values.push(sanitized[frontendField] || null);
      } else {
        values.push(sanitized[frontendField] ?? '');
      }
    });

    updates.push('status = ?');
    values.push(newStatus);

    if (submittedAt) {
      updates.push('submitted_at = ?');
      values.push(submittedAt);
    } else {
      updates.push('submitted_at = NULL');
    }

    if (newStatus === 'submitted') {
      updates.push('reviewed_by = NULL');
      updates.push('admin_comments = NULL');
      updates.push('approved_at = NULL');
      updates.push('rejected_at = NULL');
    }

    updates.push('updatedAt = NOW()');
    values.push(id);

    const sql = `UPDATE campaigns SET ${updates.join(', ')} WHERE id = ?`;
    await db.sequelize.query(sql, { replacements: values, type: db.sequelize.QueryTypes.UPDATE, transaction });

    // Delete and re-insert milestones within transaction
    if (Array.isArray(sanitized.milestones)) {
      await db.sequelize.query('DELETE FROM campaign_milestones WHERE campaign_id = ?',
        { replacements: [id], type: db.sequelize.QueryTypes.DELETE, transaction });

      for (let i = 0; i < sanitized.milestones.length; i++) {
        const m = sanitized.milestones[i];
        if (!m.title?.trim()) continue;
        await db.sequelize.query(
          `INSERT INTO campaign_milestones (campaign_id, title, description, target_amount, order_index, target_date)
           VALUES (?, ?, ?, ?, ?, ?)`,
          {
            replacements: [id, m.title.trim(), m.description?.trim() || '', parseFloat(String(m.amount || 0).replace(/,/g, '')) || 0, i, m.targetDate || null],
            type: db.sequelize.QueryTypes.INSERT,
            transaction
          }
        );
      }
    }

    await transaction.commit();

    // If email verification was required but not met, return 403 after saving as draft
    if (emailNotVerifiedError) {
      return res.status(403).send({
        success: false,
        code: "EMAIL_NOT_VERIFIED",
        message: "Verify your email to submit this campaign. Your draft has been saved.",
        data: { id: parseInt(id), status: 'draft' }
      });
    }

    res.status(200).send({
      success: true,
      message: newStatus === 'draft' ? 'Campaign saved as draft' : 'Campaign submitted for approval',
      data: { id: parseInt(id), status: newStatus }
    });
  } catch (error) {
    await transaction.rollback();
    logger.error('Error updating campaign:', error);
    res.status(500).send({ success: false, message: 'Error updating campaign' });
  }
};

// Delete campaign
const deleteCampaign = async (req, res) => {
  const transaction = await db.sequelize.transaction();

  try {
    const { id } = req.params;
    const founderId = req.userId;

    // Look up campaign with ownership check in same transaction
    const [campaign] = await db.sequelize.query(
      'SELECT id, founder_id, status FROM campaigns WHERE id = ? AND founder_id = ?',
      { replacements: [id, founderId], transaction, type: db.sequelize.QueryTypes.SELECT }
    );

    if (!campaign) {
      await transaction.rollback();
      return res.status(404).send({
        success: false,
        message: 'Campaign not found or unauthorized'
      });
    }

    // Allow only draft and rejected campaigns to be deleted
    if (!['draft', 'rejected'].includes(campaign.status)) {
      await transaction.rollback();
      return res.status(400).send({
        success: false,
        message: 'Only draft or rejected campaigns can be deleted.'
      });
    }

    // Delete child rows first, then campaign (one transaction)
    const childTables = [
      'campaign_milestones',
      'campaign_images',
      'campaign_views',
      'campaign_favorites',
      'campaign_tags'
    ];

    for (const table of childTables) {
      try {
        await db.sequelize.query(
          `DELETE FROM ${table} WHERE campaign_id = ?`,
          { replacements: [id], transaction, type: db.sequelize.QueryTypes.DELETE }
        );
      } catch (e) {
        // Production was created by an older script and may lack some child tables.
        // A missing table means there is nothing to delete; anything else is a real error.
        const errno = e.original?.errno ?? e.parent?.errno;
        if (errno !== 1146) throw e;
        logger.warn(`deleteCampaign: table ${table} does not exist, skipped`);
      }
    }

    // Delete campaign itself
    await db.sequelize.query(
      'DELETE FROM campaigns WHERE id = ?',
      { replacements: [id], transaction, type: db.sequelize.QueryTypes.DELETE }
    );

    await transaction.commit();

    res.status(200).send({
      success: true,
      message: 'Campaign deleted successfully'
    });
  } catch (error) {
    await transaction.rollback();
    logger.error('Error deleting campaign:', error);
    res.status(500).send({
      success: false,
      message: 'Error deleting campaign'
    });
  }
};

// Withdraw campaign from review back to draft
const withdrawCampaign = async (req, res) => {
  try {
    const { id } = req.params;
    const founderId = req.userId;

    const [campaign] = await db.sequelize.query(
      'SELECT id, founder_id, status FROM campaigns WHERE id = ? AND founder_id = ?',
      { replacements: [id, founderId], type: db.sequelize.QueryTypes.SELECT }
    );

    if (!campaign) {
      return res.status(404).send({
        success: false,
        message: 'Campaign not found or unauthorized'
      });
    }

    if (!['submitted', 'under_review'].includes(campaign.status)) {
      return res.status(400).send({
        success: false,
        message: 'Only campaigns under review can be withdrawn'
      });
    }

    await db.sequelize.query(
      'UPDATE campaigns SET status = ?, submitted_at = NULL, updatedAt = NOW() WHERE id = ?',
      { replacements: ['draft', id], type: db.sequelize.QueryTypes.UPDATE }
    );

    res.status(200).send({
      success: true,
      data: { id: parseInt(id), status: 'draft' }
    });
  } catch (error) {
    logger.error('Error withdrawing campaign:', error);
    res.status(500).send({
      success: false,
      message: 'Error withdrawing campaign'
    });
  }
};

// ================= VIEWS & INTERACTION =================

// Track view count - optional auth, de-duplicated per 24 hours
const trackCampaignView = async (req, res) => {
  try {
    const { campaignId } = req.params;
    const userId = req.userId || null;
    const ipAddress = req.ip || req.headers['x-forwarded-for'] || '0.0.0.0';

    const [campaign] = await db.sequelize.query(
      'SELECT founder_id FROM campaigns WHERE id = ?',
      { replacements: [campaignId], type: db.sequelize.QueryTypes.SELECT }
    );

    if (!campaign) {
      return res.status(404).send({ success: false, message: 'Campaign not found' });
    }

    // Don't count the campaign owner's own views
    if (userId && userId === campaign.founder_id) {
      return res.status(200).send({ success: true, message: 'View not tracked (campaign owner)' });
    }

    // Check for duplicate views (at most one per user/IP per campaign per 24 hours)
    const [recentView] = await db.sequelize.query(
      `SELECT id FROM campaign_views 
       WHERE campaign_id = ? 
       AND (
         (user_id = ? AND user_id IS NOT NULL) 
         OR (ip_address = ? AND user_id IS NULL)
       )
       AND viewed_at > DATE_SUB(NOW(), INTERVAL 24 HOUR)
       LIMIT 1`,
      {
        replacements: [campaignId, userId, ipAddress],
        type: db.sequelize.QueryTypes.SELECT
      }
    );

    if (recentView) {
      return res.status(200).send({ success: true, message: 'View already tracked today' });
    }

    // Insert new view
    await db.sequelize.query(
      'INSERT INTO campaign_views (campaign_id, user_id, ip_address) VALUES (?, ?, ?)',
      { replacements: [campaignId, userId, ipAddress], type: db.sequelize.QueryTypes.INSERT }
    );

    // Only increment view_count when a new view is inserted
    await db.sequelize.query(
      'UPDATE campaigns SET view_count = COALESCE(view_count, 0) + 1 WHERE id = ?',
      { replacements: [campaignId], type: db.sequelize.QueryTypes.UPDATE }
    );

    res.status(200).send({ success: true, message: 'View tracked successfully' });
  } catch (error) {
    res.status(500).send({ success: false, message: 'Error tracking view' });
  }
};

// ================= STATS & ANALYTICS =================

// Get founder dashboard stats
const getFounderStats = async (req, res) => {
  try {
    const founderId = req.userId;

    if (CampaignStatsService && typeof CampaignStatsService.getFounderDashboardStats === 'function') {
      const stats = await CampaignStatsService.getFounderDashboardStats(founderId);
      return res.status(200).send({ success: true, data: stats });
    }

    const [stats] = await db.sequelize.query(
      `SELECT 
        COUNT(id) as total_campaigns,
        SUM(CASE WHEN status = 'approved' THEN 1 ELSE 0 END) as active_campaigns,
        COALESCE(SUM(current_amount), 0) as total_raised,
        COALESCE(SUM(view_count), 0) as total_views
       FROM campaigns WHERE founder_id = ?`,
      { replacements: [founderId], type: db.sequelize.QueryTypes.SELECT }
    );

    res.status(200).send({ success: true, data: stats });
  } catch (error) {
    res.status(500).send({ success: false, message: 'Error fetching founder stats' });
  }
};

// Get individual campaign stats
const getCampaignStats = async (req, res) => {
  try {
    const { id } = req.params;

    const [stats] = await db.sequelize.query(
      `SELECT id, target_amount, current_amount, view_count, status
       FROM campaigns WHERE id = ?`,
      { replacements: [id], type: db.sequelize.QueryTypes.SELECT }
    );

    if (!stats) {
      return res.status(404).send({ success: false, message: 'Campaign stats not found' });
    }

    res.status(200).send({
      success: true,
      data: {
        targetAmount: parseFloat(stats.target_amount || 0),
        current_amount: parseFloat(stats.current_amount || 0),
        viewCount: parseInt(stats.view_count || 0),
        status: stats.status
      }
    });
  } catch (error) {
    res.status(500).send({ success: false, message: 'Error fetching campaign stats' });
  }
};

// Get single campaign analytics
const getCampaignAnalytics = async (req, res) => {
  try {
    const { id } = req.params;
    const founderId = req.userId;

    const [campaign] = await db.sequelize.query(
      'SELECT id FROM campaigns WHERE id = ? AND founder_id = ?',
      { replacements: [id, founderId], type: db.sequelize.QueryTypes.SELECT }
    );

    if (!campaign) {
      return res.status(404).send({ success: false, message: 'Campaign not found or unauthorized' });
    }

    if (CampaignStatsService && typeof CampaignStatsService.getCampaignAnalytics === 'function') {
      const analytics = await CampaignStatsService.getCampaignAnalytics(id);
      return res.status(200).send({ success: true, data: analytics });
    }

    res.status(200).send({
      success: true,
      data: { message: 'Analytics data' }
    });
  } catch (error) {
    res.status(500).send({ success: false, message: 'Error fetching campaign analytics' });
  }
};

// Delete gallery image (founder only, draft/rejected campaigns only)
const deleteCampaignImage = async (req, res) => {
  try {
    const { campaignId, imageId } = req.params;
    const founderId = req.userId;

    const [campaign] = await db.sequelize.query(
      'SELECT id, founder_id, status FROM campaigns WHERE id = ? AND founder_id = ?',
      { replacements: [campaignId, founderId], type: db.sequelize.QueryTypes.SELECT }
    );

    if (!campaign) {
      return res.status(404).send({ success: false, message: 'Campaign not found or unauthorized' });
    }

    if (!['draft', 'rejected'].includes(campaign.status)) {
      return res.status(400).send({ success: false, message: 'Cannot delete images from approved campaigns' });
    }

    const [image] = await db.sequelize.query(
      'SELECT id, image_url FROM campaign_images WHERE id = ? AND campaign_id = ?',
      { replacements: [imageId, campaignId], type: db.sequelize.QueryTypes.SELECT }
    );

    if (!image) {
      return res.status(404).send({ success: false, message: 'Image not found' });
    }

    // Delete from Cloudinary if it's a cloudinary URL
    if (image.image_url && image.image_url.includes('cloudinary')) {
      try {
        const urlParts = image.image_url.split('/');
        const publicId = urlParts[urlParts.length - 1].split('.')[0];
        await cloudinary.uploader.destroy(`darb/campaigns/${publicId}`);
      } catch (err) {
        logger.warn('Failed to delete image from Cloudinary:', err.message);
        // Don't fail the request if Cloudinary deletion fails
      }
    }

    // Delete from database
    await db.sequelize.query(
      'DELETE FROM campaign_images WHERE id = ?',
      { replacements: [imageId], type: db.sequelize.QueryTypes.DELETE }
    );

    res.status(200).send({
      success: true,
      message: 'Image deleted successfully'
    });
  } catch (error) {
    logger.error('Error deleting campaign image:', error);
    res.status(500).send({ success: false, message: 'Error deleting image' });
  }
};

// ================= EXPORTS =================

module.exports = {
  // Discovery & Public
  getFeaturedCampaigns,
  getRecentCampaigns,
  searchCampaigns,
  getAllCampaigns,
  getCampaignById,
  getRelatedCampaigns,

  // User Specific
  getMyCampaigns,
  getViewedCampaigns,
  getFundedCampaigns,
  getAllMyCampaignsData,

  // CRUD & Editing
  createCampaign,
  uploadCampaignImage,
  uploadCampaignDocument,
  deleteCampaignImage,
  getCampaignForEdit,
  updateCampaign,
  deleteCampaign,
  withdrawCampaign,

  // Interactions
  trackCampaignView,

  // Analytics & Stats
  getFounderStats,
  getCampaignStats,
  getCampaignAnalytics
};