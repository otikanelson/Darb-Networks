// CampaignEditor

import React, { useState, useCallback, useEffect, useRef, useMemo } from 'react';
import DarbLoader from '../DarbLoader';
import { useNavigate } from 'react-router-dom';
import { getAuth } from 'firebase/auth';
import { AnimatePresence, motion } from 'framer-motion';
import Confetti from 'react-confetti';
import { buildApiUrl, buildImageUrl } from '../../config/apiUrl';
import { useCountry } from '../../context/CountryContext';
import { useAuth } from '../../context/AuthContext';
import ApiService from '../../services/apiService';
import RichEditor from './RichEditor';
import toast from 'react-hot-toast';
import { saveDraftToLocalStorage } from '../../utils/draftManager';
import { FadeIn, Stagger, LottiePlayer } from '../../animations/components';
import SaveStatusIndicator from '../campaign/SaveStatusIndicator';
import {
  ChevronLeft, ChevronRight, Check, AlertCircle, Save, Mail,
  Send, X, Plus, Trash2, Image as ImageIcon,
  DollarSign, MapPin, Calendar, Info, ArrowRight, FileText, Link as LinkIcon, Download,
} from 'lucide-react';

// ── data ──────────────────────────────────────────────────────────────────
const CATEGORIES = [
  'Audio','Tools','Education','Energy & Green Tech','Fashion & Wearables',
  'Food & Beverages','Health & Fitness','Home','Phones & Accessories',
  'Business & Finance','Transportation','Travel & Outdoors','Art','Comics',
  'Dance & Theater','Film','Music','Photography','Podcasts, Blogs & Vlogs',
  'Tabletop Games','Video Games','TV series & Shows','Writing & Publishing',
  'Culture','Environment','Human Rights','Local Businesses','Wellness',
];

const STEPS = [
  {
    id: 'basics',
    label: 'Basics',
    title: 'Start with the essentials',
    description: 'Give your campaign a name, pick a category, and write a short pitch that hooks investors in the first sentence.',
    fields: ['title','category','location','description'],
  },
  {
    id: 'problem',
    label: 'The Problem',
    title: 'What problem are you solving?',
    description: 'Investors fund solutions to real problems. Be specific — use data, name who is affected, and show the cost of inaction.',
    fields: ['problemStatement'],
  },
  {
    id: 'solution',
    label: 'Solution',
    title: 'How do you solve it?',
    description: 'Walk investors through your product or service. Explain how it works and why your approach is the right one.',
    fields: ['solution'],
  },
  {
    id: 'market',
    label: 'Market',
    title: 'How big is the opportunity?',
    description: 'Show the size of your market, who your competitors are, and what gives you a lasting edge over them.',
    fields: ['marketAnalysis','competitiveAdvantage'],
  },
  {
    id: 'business',
    label: 'Business',
    title: 'How do you make money?',
    description: 'Describe your revenue model, go-to-market strategy, and where this investment goes. Add financial projections.',
    fields: ['businessPlan','financialProjections'],
  },
  {
    id: 'team',
    label: 'Team',
    title: 'Who is building this?',
    description: 'Investors back people as much as ideas. Introduce your team, and be honest about the risks you face. You can include contact details, images and references',
    fields: ['teamInformation','risksAndChallenges'],
  },
  {
    id: 'media',
    label: 'Media',
    title: 'Show, don\'t just tell',
    description: 'A great cover image and pitch video dramatically increase investor confidence. Add gallery images too.',
    fields: [],
  },
  {
    id: 'documents',
    label: 'Documents',
    title: 'Share supporting documents',
    description: 'Links to pitch decks, whitepapers, financial models, or other resources that help investors understand your business better.',
    fields: [],
  },
  {
    id: 'funding',
    label: 'Funding',
    title: 'Set your funding targets',
    description: 'How much do you need, and what\'s the minimum someone can invest? Set a deadline to create urgency.',
    fields: ['targetAmount','minimumInvestment'],
  },
];

// The backend answers 400 with { message: 'Validation failed', errors: { field: 'why' } }.
// Show the first real reason instead of the generic message.
const describeSaveError = (err) => {
  const fieldErrors = err?.response?.data?.errors;
  const valid = fieldErrors && typeof fieldErrors === 'object';
  const first = valid ? Object.values(fieldErrors).find(Boolean) : null;
  return {
    fieldErrors: valid ? fieldErrors : null,
    message: first || err?.response?.data?.message || err?.message || 'Something went wrong.',
    isNetwork: !err?.response, // no response at all = offline / server unreachable
  };
};

// ── helpers ───────────────────────────────────────────────────────────────
const stripHtml = (h) => h?.replace(/<[^>]*>/g, '').trim() || '';
const fmtNum = (v) => {
  const n = parseFloat(String(v || '').replace(/,/g, ''));
  return isNaN(n) ? v : n.toLocaleString('en-NG');
};

// ── tiny components ───────────────────────────────────────────────────────
const Label = ({ children, required, sub }) => (
  <div className="mb-2">
    <label className="text-sm font-semibold text-gray-800">
      {children}{required && <span className="text-red-400 ml-1">*</span>}
    </label>
    {sub && <p className="text-xs text-gray-400 mt-0.5">{sub}</p>}
  </div>
);

const Err = ({ msg }) => msg
  ? <p className="mt-2 text-xs text-red-500 flex items-center gap-1"><AlertCircle className="h-3 w-3" />{msg}</p>
  : null;

const inp = (err) =>
  `w-full px-4 py-3 rounded-xl border outline-none transition-all text-gray-900 text-sm
   focus:ring-2 focus:ring-primary-500 focus:border-transparent
   ${err ? 'border-red-300 bg-red-50' : 'border-gray-200 bg-white hover:border-gray-300'}`;

// Preview URL for anything the media step can hold:
//  - a File/Blob the founder just picked  → object URL (cached, so re-renders don't leak new ones)
//  - a saved image: a URL string, or an object from the API like { id, image_url }
// Saved gallery images arrive as objects; passing those to createObjectURL crashed the whole step.
const objectUrlCache = new WeakMap();
const previewSrc = (item) => {
  if (!item) return '';
  if (item instanceof Blob) {
    if (!objectUrlCache.has(item)) objectUrlCache.set(item, URL.createObjectURL(item));
    return objectUrlCache.get(item);
  }
  const url = typeof item === 'string' ? item : item.image_url || item.imageUrl || item.url || '';
  return /^(https?:|data:|blob:)/i.test(url) ? url : buildImageUrl(url);
};

// ── ImageUploadZone ───────────────────────────────────────────────────────
const ImageUploadZone = ({ value, onChange, onRemove, multiple = false, compact = false }) => {
  const onDrop = useCallback((e) => {
    e.preventDefault();
    const files = Array.from(e.dataTransfer.files).filter(f => f.type.startsWith('image/'));
    if (files.length) onChange(multiple ? files : files[0]);
  }, [onChange, multiple]);

  const src = previewSrc;

  return (
    <div className="space-y-3">
      {/* previews */}
      {!multiple && value && (
        <div className="relative inline-block group">
          <img src={src(value)} alt="" className="h-48 w-auto max-w-full rounded-2xl object-cover border border-gray-100 shadow-sm" />
          <button type="button" onClick={onRemove}
            className="absolute top-2 right-2 bg-black/60 text-white rounded-full p-1.5 opacity-0 group-hover:opacity-100 transition hover:bg-red-600">
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
      {multiple && Array.isArray(value) && value.length > 0 && (
        <div className="flex flex-wrap gap-3">
          {value.map((item, i) => (
            <div key={i} className="relative group">
              <img src={src(item)} alt="" className="h-24 w-24 rounded-xl object-cover border border-gray-100" />
              <button type="button" onClick={() => onRemove(i)}
                className="absolute top-1 right-1 bg-black/60 text-white rounded-full p-1 opacity-0 group-hover:opacity-100 transition hover:bg-red-600">
                <X className="h-3 w-3" />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* drop zone */}
      <label onDragOver={e => e.preventDefault()} onDrop={onDrop}
        className={`flex flex-col items-center justify-center border-2 border-dashed rounded-2xl cursor-pointer transition-all
          hover:border-primary-400 hover:bg-primary-50/50 group
          ${compact ? 'h-24' : 'h-40'}
          ${(!multiple && value) || (multiple && value?.length >= 8) ? 'border-gray-100 bg-gray-50' : 'border-gray-200 bg-white'}`}>
        <ImageIcon className="h-7 w-7 text-gray-300 group-hover:text-primary-500 transition mb-1.5" />
        <span className="text-sm text-gray-400 group-hover:text-primary-600 transition">
          Drop here or <span className="font-medium underline underline-offset-2">browse</span>
        </span>
        <span className="text-xs text-gray-300 mt-1">JPG, PNG, WebP · max 10 MB</span>
        <input type="file" className="hidden" accept="image/*" multiple={multiple}
          onChange={e => { onChange(multiple ? Array.from(e.target.files) : e.target.files[0]); e.target.value = ''; }} />
      </label>
    </div>
  );
};

// ── VideoList ─────────────────────────────────────────────────────────────
const VideoList = ({ videos, onChange }) => {
  const update = (i, v) => { const a = [...videos]; a[i] = v; onChange(a); };
  const remove = (i) => onChange(videos.filter((_, idx) => idx !== i));
  return (
    <div className="space-y-2.5">
      {videos.map((url, i) => (
        <div key={i} className="flex gap-2 items-center">
          <input type="url" value={url} onChange={e => update(i, e.target.value)}
            placeholder="https://youtube.com/watch?v=  "
            className={inp(false) + ' flex-1'} />
          <button type="button" onClick={() => remove(i)}
            className="p-2.5 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-xl border border-gray-200 transition flex-shrink-0">
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      ))}
      <button type="button" onClick={() => onChange([...videos, ''])}
        className="flex items-center gap-1.5 text-sm text-primary-600 font-medium hover:text-primary-700 transition mt-1">
        <Plus className="h-4 w-4" /> Add another video
      </button>
    </div>
  );
};

// Vercel rejects request bodies over ~4.5 MB, so the backend caps documents at 4 MB. Check here first.
const DOC_MAX_BYTES = 4 * 1024 * 1024;

// ── DocumentUploadZone ────────────────────────────────────────────────────
const DocumentUploadZone = ({ documents, onChange }) => {
  const [inputType, setInputType] = useState('url'); // 'url' or 'file'
  const [urlInput, setUrlInput] = useState('');
  const [nameInput, setNameInput] = useState('');
  const fileInputRef = useRef(null);

  const addDocument = () => {
    if (inputType === 'url') {
      if (!urlInput.trim() || !nameInput.trim()) return;
      if (!/^https:\/\//i.test(urlInput.trim())) {
        toast.error('Links must start with https://');
        return;
      }
      onChange([...documents, { type: 'link', name: nameInput, url: urlInput, uploadedAt: new Date().toISOString() }]);
      setUrlInput('');
      setNameInput('');
    }
  };

  const handleFileSelect = (e) => {
    const file = e.target.files?.[0];
    e.target.value = ''; // allow picking the same file again after an error
    if (!file) return;
    if (file.size > DOC_MAX_BYTES) {
      toast.error(`"${file.name}" is ${(file.size / 1048576).toFixed(1)} MB. Documents can be up to 4 MB. Try compressing it or add it as a link.`);
      return;
    }
    // No name typed? Use the file name without its extension instead of silently doing nothing
    const name = nameInput.trim() || file.name.replace(/\.[^.]+$/, '').slice(0, 100);

    // Store file object with metadata
    onChange([...documents, { type: 'file', name, file, size: file.size, uploadedAt: new Date().toISOString() }]);
    setNameInput('');
    e.target.value = ''; // Reset input
  };

  const triggerFileInput = () => {
    if (nameInput.trim()) {
      fileInputRef.current?.click();
    }
  };

  const removeDocument = (i) => onChange(documents.filter((_, idx) => idx !== i));

  const formatFileSize = (bytes) => {
    if (!bytes) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  return (
    <div className="space-y-5">
      {/* Document List */}
      {documents.length > 0 && (
        <div className="space-y-2">
          {documents.map((doc, i) => (
            <div key={i} className="flex items-center justify-between bg-gray-50 p-3 rounded-lg border border-gray-100 hover:border-gray-200 transition">
              <div className="flex items-center gap-3 flex-1 min-w-0">
                <div className="flex-shrink-0">
                  {doc.type === 'link' ? (
                    <LinkIcon className="h-5 w-5 text-blue-500" />
                  ) : (
                    <FileText className="h-5 w-5 text-orange-500" />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-900 truncate">{doc.name}</p>
                  <p className="text-xs text-gray-500">
                    {doc.type === 'link' ? (
                      <a href={doc.url} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline truncate block">
                        {doc.url}
                      </a>
                    ) : doc.uploading ? (
                      <span className="text-primary-600">Uploading…</span>
                    ) : doc.uploadError ? (
                      <span className="text-red-600">Upload failed: {doc.uploadError}. Remove and try again.</span>
                    ) : !doc.url ? (
                      <span className="text-amber-600">Waiting to upload. Add a title first.</span>
                    ) : (
                      <a href={doc.url} target="_blank" rel="noopener noreferrer" className="hover:underline">
                        {doc.size ? formatFileSize(doc.size) : 'Uploaded'} · Open
                      </a>
                    )}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => removeDocument(i)}
                className="ml-2 p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition flex-shrink-0"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Add Document Section */}
      <div className="bg-gradient-to-br from-blue-50 to-indigo-50 border-2 border-dashed border-blue-200 rounded-2xl p-6">
        <div className="flex gap-4 mb-4">
          <button
            type="button"
            onClick={() => setInputType('url')}
            className={`flex-1 py-2 px-4 rounded-lg font-medium transition ${
              inputType === 'url'
                ? 'bg-blue-600 text-white'
                : 'bg-white text-gray-700 border border-gray-200 hover:border-blue-300'
            }`}
          >
            <LinkIcon className="h-4 w-4 inline mr-2" /> Add Link
          </button>
          <button
            type="button"
            onClick={() => setInputType('file')}
            className={`flex-1 py-2 px-4 rounded-lg font-medium transition ${
              inputType === 'file'
                ? 'bg-blue-600 text-white'
                : 'bg-white text-gray-700 border border-gray-200 hover:border-blue-300'
            }`}
          >
            <FileText className="h-4 w-4 inline mr-2" /> Upload File
          </button>
        </div>

        {inputType === 'url' ? (
          <div className="space-y-3">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Document Name</label>
              <input
                type="text"
                value={nameInput}
                onChange={e => setNameInput(e.target.value)}
                placeholder="e.g. Pitch Deck, Financial Model"
                className={inp(false)}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">URL</label>
              <input
                type="url"
                value={urlInput}
                onChange={e => setUrlInput(e.target.value)}
                placeholder="https://docs.google.com/presentation/   or https://example.com/model.xlsx"
                className={inp(false)}
              />
            </div>
            <button
              type="button"
              onClick={addDocument}
              disabled={!urlInput.trim() || !nameInput.trim()}
              className="w-full py-2 px-4 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 font-medium transition"
            >
              <Plus className="h-4 w-4 inline mr-2" /> Add Link
            </button>
          </div>
        ) : (
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Document Name</label>
            <input
              type="text"
              value={nameInput}
              onChange={e => setNameInput(e.target.value)}
              placeholder="e.g. Pitch Deck, Financial Model"
              className={inp(false) + ' mb-3'}
            />
            <input
              ref={fileInputRef}
              type="file"
              onChange={handleFileSelect}
              className="hidden"
              accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.csv"
            />
            <button
              type="button"
              onClick={triggerFileInput}
              disabled={!nameInput.trim()}
              className="relative w-full cursor-pointer border-2 border-dashed border-blue-300 rounded-lg p-6 text-center hover:border-blue-400 hover:bg-blue-100 transition disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Download className="h-8 w-8 text-blue-500 mx-auto mb-2" />
              <p className="text-sm font-medium text-gray-700">Click to select a file</p>
              <p className="text-xs text-gray-500 mt-1">PDF, Word, Excel, PowerPoint, TXT, CSV · max 4 MB</p>
            </button>
          </div>
        )}
      </div>

      <p className="text-xs text-gray-500">
         <strong>Tip:</strong> Upload pitch decks, financial models, whitepapers, market research, or any documents that strengthen your campaign. 
        You can add links to Google Drive, Dropbox, or direct file uploads.
      </p>
    </div>
  );
};

// ── CampaignEditor ────────────────────────────────────────────────────────
const CampaignEditor = ({ mode = 'create', initialData = {}, campaignId }) => {
  const navigate = useNavigate();
  const { country, countries } = useCountry();
  const { user, updateUserContext } = useAuth();
  const auth = getAuth();
  
  const [step, setStep] = useState(0);
  // Furthest step reached. Editing an existing campaign unlocks every step, so a filled-out
  // draft can jump straight to Funding/Submit instead of clicking Continue nine times.
  const [furthest, setFurthest] = useState(mode === 'edit' ? STEPS.length - 1 : 0);
  const jumpTo = (i) => {
    if (i > furthest || i === step) return;
    setErrors({}); setGlobalError('');
    setStep(i);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };
  const [errors, setErrors] = useState({});
  const [globalError, setGlobalError] = useState('');
  const [saving, setSaving] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [emailVerified, setEmailVerified] = useState(null);
  const [verificationCooldown, setVerificationCooldown] = useState(0);

  // Simply read the current state - no syncing in components
  useEffect(() => {
    if (auth.currentUser) {
      setEmailVerified(auth.currentUser.emailVerified);
    }
  }, [user?.isEmailVerified]);

  const [form, setForm] = useState({
    title: initialData.title || '',
    description: initialData.description || '',
    category: initialData.category || '',
    location: initialData.location || '',
    // Where the business operates. Decides which country's homepage shows the campaign.
    // Defaults to the site's selected country, but the founder confirms it explicitly.
    country: initialData.country || country?.name || 'Nigeria',
    problemStatement: initialData.problemStatement || '',
    solution: initialData.solution || '',
    marketAnalysis: initialData.marketAnalysis || '',
    competitiveAdvantage: initialData.competitiveAdvantage || '',
    businessPlan: initialData.businessPlan || '',
    financialProjections: initialData.financialProjections || '',
    teamInformation: initialData.teamInformation || '',
    risksAndChallenges: initialData.risksAndChallenges || '',
    targetAmount: initialData.targetAmount ? String(initialData.targetAmount) : '',
    minimumInvestment: initialData.minimumInvestment ? String(initialData.minimumInvestment) : '',
    maximumInvestment: initialData.maximumInvestment ? String(initialData.maximumInvestment) : '',
    endDate: initialData.endDate ? initialData.endDate.split('T')[0] : '',
    // Campaign length in days. The clock starts on approval (deadline = approved_at + duration_days).
    durationDays: String(initialData.durationDays || initialData.duration_days || 60),
  });

  const [mainImage, setMainImage] = useState(initialData.mainImageUrl || null);
  const [mainImageFile, setMainImageFile] = useState(null);
  // Saved gallery images ({ id, image_url } from the API). Removable via DELETE /campaigns/:id/images/:imageId
  const [galleryImages, setGalleryImages] = useState(
    (initialData.galleryImages || []).filter((g) => g && (typeof g === 'string' || g.image_url || g.imageUrl || g.url))
  );
  const [galleryFiles, setGalleryFiles] = useState([]);
  const [videos, setVideos] = useState(
    initialData.videoUrl ? initialData.videoUrl.split(',').map(v => v.trim()).filter(Boolean) : ['']
  );
  const emptyMs = () => ({ title: '', description: '', amount: '', targetDate: '' });
  const [milestones, setMilestones] = useState(initialData.milestones?.length ? initialData.milestones : [emptyMs()]);
  const [documents, setDocuments] = useState(initialData.documents ? (Array.isArray(initialData.documents) ? initialData.documents : []) : []);

  // ── auto-save state ──────────────────────────────────────────────────────
  // Live campaign id: starts from prop, may be set after first POST
  const [liveCampaignId, setLiveCampaignId] = useState(campaignId || null);
  const liveCampaignIdRef = useRef(campaignId || null);
  const [autoSaveStatus, setAutoSaveStatus] = useState({ isSaving: false, lastSaved: null, error: null });

  // Refs that don't need to trigger re-renders
  const creatingRef = useRef(false);      // first POST in flight
  const savingRef = useRef(false);        // any auto-save in flight
  const dirtyRef = useRef(false);         // change arrived while save was in flight
  const lastSavedPayloadRef = useRef(null);
  const autoSaveTimerRef = useRef(null);
  const execAutoSaveRef = useRef(null);   // always the latest execAutoSave
  const hasUnsavedRef = useRef(null);     // always the latest hasUnsavedChanges

  // Keep the ref in sync whenever the live id changes
  useEffect(() => { liveCampaignIdRef.current = liveCampaignId; }, [liveCampaignId]);

  // ── payload builder (also used by manual save) ──────────────────────────
  const payload = useCallback((isDraft) => ({
    title: form.title, description: form.description,
    category: form.category, location: form.location,
    problemStatement: form.problemStatement, solution: form.solution,
    marketAnalysis: form.marketAnalysis, competitiveAdvantage: form.competitiveAdvantage,
    businessPlan: form.businessPlan, financialProjections: form.financialProjections,
    teamInformation: form.teamInformation, risksAndChallenges: form.risksAndChallenges,
    targetAmount: parseFloat(String(form.targetAmount).replace(/,/g, '')) || 0,
    minimumInvestment: parseFloat(String(form.minimumInvestment).replace(/,/g, '')) || 0,
    maximumInvestment: form.maximumInvestment ? parseFloat(String(form.maximumInvestment).replace(/,/g, '')) : null,
    videoUrl: videos.filter(Boolean).join(','),
    endDate: null, // replaced by durationDays; clear any old fixed date
    durationDays: parseInt(form.durationDays, 10) || 60,
    milestones: milestones.filter(m => m.title.trim()),
    // Keep size/filename: the upload endpoint stores them, and leaving them out here made every
    // later auto-save overwrite them (documents came back as "0 B").
    documents: documents.map(doc => ({
      type: doc.type, name: doc.name, url: doc.url || null, uploadedAt: doc.uploadedAt,
      ...(doc.size ? { size: doc.size } : {}),
      ...(doc.filename ? { filename: doc.filename } : {}),
    })),
    // The editor has no country field; the site-wide country picker decides it
    country: form.country || 'Nigeria',
    isDraft,
  }), [form, videos, milestones, documents]);

  // ── core auto-save executor ──────────────────────────────────────────────
  const execAutoSave = useCallback(async () => {
    // Don't auto-save rejected campaigns or while submitting
    if (initialData?.status === 'rejected') return;
    if (submitting) return;

    const p = payload(true);
    const serialised = JSON.stringify(p);

    // Skip if nothing changed since last successful save
    if (serialised === lastSavedPayloadRef.current) return;

    // Only one request at a time; mark dirty so we retry after
    if (savingRef.current) { dirtyRef.current = true; return; }

    const id = liveCampaignIdRef.current;

    // First save: only POST when title is long enough; don't start while a POST is already in flight
    if (!id) {
      if (form.title.trim().length < 3) return;
      if (creatingRef.current) { dirtyRef.current = true; return; }

      creatingRef.current = true;
      savingRef.current = true;
      dirtyRef.current = false;
      setAutoSaveStatus(s => ({ ...s, isSaving: true, error: null }));

      try {
        const result = await ApiService.post(buildApiUrl('/campaigns'), p);
        const newId = result.id || result.campaign?.id;
        if (!newId) throw new Error('No id in response');

        liveCampaignIdRef.current = newId;
        setLiveCampaignId(newId);
        lastSavedPayloadRef.current = serialised;
        setAutoSaveStatus({ isSaving: false, lastSaved: new Date(), error: null });

        // Rewrite the URL so a refresh lands on the edit page. Not navigate(): that would
        // remount the editor through EditCampaign and drop unsaved typing and picked images.
        window.history.replaceState(window.history.state, '', `/edit-campaign/${newId}`);
      } catch (err) {
        // Keep a local copy either way, but only say "offline" when the server never answered.
        // A 400 means the server rejected the data: say why, and mark the field.
        const info = describeSaveError(err);
        const userId = auth.currentUser?.uid;
        if (userId) saveDraftToLocalStorage(userId, { ...form, milestones, videos, step });
        if (info.fieldErrors) setErrors(p => ({ ...p, ...info.fieldErrors }));
        setAutoSaveStatus({ isSaving: false, lastSaved: null, error: info.isNetwork && userId ? 'offline' : info.message });
      } finally {
        creatingRef.current = false;
        savingRef.current = false;
        if (dirtyRef.current) {
          dirtyRef.current = false;
          setTimeout(() => execAutoSaveRef.current?.(), 0);
        }
      }
      return;
    }

    // Subsequent saves: PUT
    savingRef.current = true;
    dirtyRef.current = false;
    setAutoSaveStatus(s => ({ ...s, isSaving: true, error: null }));

    try {
      await ApiService.put(buildApiUrl(`/campaigns/${id}`), p);
      lastSavedPayloadRef.current = serialised;
      setAutoSaveStatus({ isSaving: false, lastSaved: new Date(), error: null });
    } catch (err) {
      // Keep a local copy either way, but only say "offline" when the server never answered.
      // A 400 means the server rejected the data: say why, and mark the field.
      const info = describeSaveError(err);
      const userId = auth.currentUser?.uid;
      if (userId) saveDraftToLocalStorage(userId, { ...form, milestones, videos, step });
      if (info.fieldErrors) setErrors(p => ({ ...p, ...info.fieldErrors }));
      setAutoSaveStatus({ isSaving: false, lastSaved: null, error: info.isNetwork && userId ? 'offline' : info.message });
    } finally {
      savingRef.current = false;
      if (dirtyRef.current) {
        dirtyRef.current = false;
        setTimeout(() => execAutoSaveRef.current?.(), 0);
      }
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [payload, form, milestones, videos, step, submitting, initialData?.status, navigate]);

  execAutoSaveRef.current = execAutoSave;

  // What was loaded counts as already saved, so opening an edit page doesn't fire a PUT.
  // Must run before the trigger effect below (effects run in order).
  useEffect(() => {
    if (liveCampaignIdRef.current) lastSavedPayloadRef.current = JSON.stringify(payload(true));
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ── debounced scheduler ──────────────────────────────────────────────────
  const scheduleAutoSave = useCallback(() => {
    clearTimeout(autoSaveTimerRef.current);
    autoSaveTimerRef.current = setTimeout(() => execAutoSaveRef.current?.(), 1500);
  }, []);

  // Trigger auto-save whenever form values, milestones, or videos change
  useEffect(() => {
    scheduleAutoSave();
    return () => clearTimeout(autoSaveTimerRef.current);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [form, milestones, videos]);

  // ── unsaved-changes guard ────────────────────────────────────────────────
  const hasUnsavedChanges = useCallback(() => {
    if (submitting) return false;
    const serialised = JSON.stringify(payload(true));
    return serialised !== lastSavedPayloadRef.current;
  }, [payload, submitting]);
  hasUnsavedRef.current = hasUnsavedChanges;

  // Flush on route change (refs = latest form, not the first render's)
  useEffect(() => {
    return () => {
      clearTimeout(autoSaveTimerRef.current);
      if (hasUnsavedRef.current?.()) execAutoSaveRef.current?.();
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Browser close / reload warning
  useEffect(() => {
    const handler = (e) => {
      if (!hasUnsavedChanges()) return;
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [hasUnsavedChanges]);

  // ── field setter ─────────────────────────────────────────────────────────
  const set = (field, value) => {
    setForm(p => ({ ...p, [field]: value }));
    setErrors(p => ({ ...p, [field]: null }));
    setGlobalError('');
  };

  const validate = (idx) => {
    const e = {};
    if (idx === 0) {
      if (!form.title.trim()) e.title = 'Required';
      else if (form.title.length < 10) e.title = 'At least 10 characters';
      if (!form.category) e.category = 'Required';
      if (!form.location.trim()) e.location = 'Required';
      if (stripHtml(form.description).length < 50) e.description = 'At least 50 characters';
    }
    if (idx === 1 && !stripHtml(form.problemStatement)) e.problemStatement = 'Required';
    if (idx === 2 && !stripHtml(form.solution)) e.solution = 'Required';
    // Media: the server requires a cover image to submit
    if (idx === 6 && !mainImageFile && !mainImage) e.mainImage = 'Add a cover image before submitting';
    if (idx === 8) {
      const t = parseFloat(String(form.targetAmount).replace(/,/g, ''));
      if (!form.targetAmount || isNaN(t)) e.targetAmount = 'Required';
      else if (t < 100000) e.targetAmount = `Minimum ${country.currencySymbol}100,000`;
      if (!form.minimumInvestment) e.minimumInvestment = 'Required';
    }
    return e;
  };

  const goNext = () => {
    const e = validate(step);
    if (Object.keys(e).length) { setErrors(e); setGlobalError('Fix the highlighted fields to continue.'); return; }
    setErrors({}); setGlobalError('');
    setStep(s => {
      const next = Math.min(s + 1, STEPS.length - 1);
      setFurthest(f => Math.max(f, next));
      return next;
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };
  const goBack = () => { setStep(s => Math.max(s - 1, 0)); window.scrollTo({ top: 0, behavior: 'smooth' }); };

  const handleResendVerification = async () => {
    if (verificationCooldown > 0) return;
    try {
      await auth.currentUser.getIdTokenResult(true);
      toast.success('Verification email resent! Check your inbox.');
      setVerificationCooldown(60);
      const interval = setInterval(() => {
        setVerificationCooldown(prev => {
          if (prev <= 1) {
            clearInterval(interval);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    } catch (err) {
      toast.error('Failed to resend verification email');
    }
  };

  const handleVerified = async () => {
    try {
      await auth.currentUser.reload();
      setEmailVerified(auth.currentUser.emailVerified);
      
      if (auth.currentUser.emailVerified) {
        toast.success('Email verified! You can now submit campaigns.');
      } else {
        toast.error('Email not yet verified. Please check your inbox.');
      }
    } catch (err) {
      console.error('Error checking verification:', err);
      toast.error('Failed to check verification status');
    }
  };

  const handleSaveDraftAndVerify = async () => {
    setSaving(true);
    try {
      const p = payload(true); // isDraft = true
      const resolvedId = liveCampaignIdRef.current;
      const url = resolvedId ? buildApiUrl(`/campaigns/${resolvedId}`) : buildApiUrl('/campaigns');
      const method = resolvedId ? 'put' : 'post';
      
      try {
        const result = await ApiService[method](url, p);
        const cId = result.id || result.campaign?.id || resolvedId;
        
        if (cId && !liveCampaignIdRef.current) {
          liveCampaignIdRef.current = cId;
          setLiveCampaignId(cId);
        }
        
        if (mainImageFile && cId) {
          await uploadImg(mainImageFile, cId, false);
        }
        
        for (let i = 0; i < galleryFiles.length; i++) {
          if (cId) {
            await uploadImg(galleryFiles[i], cId, true);
          }
        }
        
        toast.success('Draft saved!');
        const returnUrl = cId ? `/edit-campaign/${cId}` : '/create-campaign';
        navigate(`/profile?tab=account&returnTo=${encodeURIComponent(returnUrl)}`);
      } catch (err) {
        // Server save failed, save to localStorage and navigate
        const userId = auth.currentUser?.uid;
        if (userId) {
          saveDraftToLocalStorage(userId, { ...form, milestones, videos, mainImageFile, galleryFiles, step });
          toast.success('Saved on this device');
          navigate(`/profile?tab=account&returnTo=${encodeURIComponent('/create-campaign')}`);
        } else {
          throw err;
        }
      }
    } catch (err) {
      console.error('Error:', err);
      toast.error('Failed to save draft');
    } finally {
      setSaving(false);
    }
  };

  const uploadImg = async (file, cId, isGallery = false) => {
    const url = isGallery 
      ? buildApiUrl(`/campaigns/${cId}/image?isGallery=true`)
      : buildApiUrl(`/campaigns/${cId}/image`);
    const result = await ApiService.uploadFiles(url, { campaignImage: file });
    return result?.imageUrl || result?.data?.imageUrl;
  };

  const uploadDoc = async (file, cId, docIndex) => {
    const formData = new FormData();
    formData.append('documentFile', file);
    formData.append('documentIndex', docIndex);
    formData.append('documentName', documents[docIndex]?.name || file.name);
    
    const url = buildApiUrl(`/campaigns/${cId}/documents`);
    // Pass the FormData object directly, not via the files parameter
    const result = await ApiService.request({ 
      method: 'POST', 
      url, 
      data: formData 
    });
    return result?.data?.documentUrl || result?.documentUrl;
  };

  // Upload picked files straight away instead of waiting for "Save draft".
  // Auto-save only stores the list, so a file picked and then left behind came back empty.
  // Needs a campaign id: for a new campaign that exists after the first auto-save (title >= 3 chars).
  const uploadingDocsRef = useRef(new Set());
  useEffect(() => {
    const cId = liveCampaignId;
    if (!cId) return;
    documents.forEach((doc, i) => {
      if (doc.type !== 'file' || !doc.file || doc.url || doc.uploadError || uploadingDocsRef.current.has(doc.file)) return;
      const file = doc.file;
      uploadingDocsRef.current.add(file);
      setDocuments(prev => prev.map(d => (d.file === file ? { ...d, uploading: true } : d)));
      uploadDoc(file, cId, i)
        .then(url => {
          setDocuments(prev => prev.map(d => (d.file === file
            ? { ...d, url: url || d.url, size: d.size || file.size, filename: file.name, file: undefined, uploading: false }
            : d)));
        })
        .catch(err => {
          const msg = err.response?.data?.message || 'please try again';
          setDocuments(prev => prev.map(d => (d.file === file ? { ...d, uploading: false, uploadError: msg } : d)));
        })
        .finally(() => uploadingDocsRef.current.delete(file));
    });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [documents, liveCampaignId]);

  const save = async (isDraft) => {
    if (!isDraft) {
      const all = {};
      [0, 1, 2, 6, 8].forEach(i => Object.assign(all, validate(i)));
      if (Object.keys(all).length) {
        setErrors(all);
        setGlobalError('Some required fields are missing. Please review all steps before submitting.');
        toast.error('Please fill in all required fields.');
        return;
      }
    }
    
    isDraft ? setSaving(true) : setSubmitting(true);
    setGlobalError('');
    
    try {
      // Always save as a DRAFT first and upload files, then (for submit) flip to submitted.
      // Submitting first failed validation for a cover image that hadn't been uploaded yet.
      const p = payload(true);
      
      // Use the live id (may have been created by auto-save) instead of the prop
      const resolvedId = liveCampaignIdRef.current;
      const url = resolvedId ? buildApiUrl(`/campaigns/${resolvedId}`) : buildApiUrl('/campaigns');
      const method = resolvedId ? 'put' : 'post';
      
      const result = await ApiService[method](url, p);
      
      if (!result.success && !result.data?.id && !result.id) {
        throw new Error(result.message || result.error || 'Save failed');
      }
      
      const cId = result.id || result.campaign?.id || resolvedId;

      // Keep live id and payload ref in sync after a manual save too
      if (cId && !liveCampaignIdRef.current) {
        liveCampaignIdRef.current = cId;
        setLiveCampaignId(cId);
      }
      lastSavedPayloadRef.current = JSON.stringify(p);
      setAutoSaveStatus({ isSaving: false, lastSaved: new Date(), error: null });
      
      if (mainImageFile && cId) {
        try {
          await uploadImg(mainImageFile, cId, false);
        } catch (imgErr) {
          console.error('Image upload failed:', imgErr);
          if (imgErr.response?.status === 401) {
            setGlobalError('Your session expired. Please log in again.');
            throw new Error('Session expired');
          }
          throw imgErr;
        }
      }
      
      for (let i = 0; i < galleryFiles.length; i++) {
        const f = galleryFiles[i];
        if (cId) {
          try {
            await uploadImg(f, cId, true);
          } catch (imgErr) {
            console.error(`Gallery image ${i + 1} upload failed:`, imgErr);
            if (imgErr.response?.status === 401) {
              setGlobalError('Your session expired. Please log in again.');
              throw new Error('Session expired');
            }
            throw imgErr;
          }
        }
      }
      
      for (let i = 0; i < documents.length; i++) {
        const doc = documents[i];
        // Skip files the background uploader already handled (or is handling)
        if (doc.type === 'file' && doc.file && !doc.url && !doc.uploading && cId) {
          try {
            await uploadDoc(doc.file, cId, i);
          } catch (docErr) {
            console.error(`Document ${i + 1} upload failed:`, docErr);
            if (docErr.response?.status === 401) {
              setGlobalError('Your session expired. Please log in again.');
              throw new Error('Session expired');
            }
            throw docErr;
          }
        }
      }
      
      // Files are up: now submit (the server validates against the stored cover image)
      if (!isDraft) {
        await ApiService.put(buildApiUrl(`/campaigns/${cId}`), payload(false));
      }

      toast.success(isDraft ? 'Draft saved!' : 'Campaign submitted for review!');
      
      // For non-draft (submission), show success screen instead of immediate navigation
      if (!isDraft) {
        setShowSuccess(true);
        return;
      }
      
      const navUrl = '/my-campaigns';
      navigate(navUrl);
      
    } catch (err) {
      
      // Handle EMAIL_NOT_VERIFIED specially: saved as draft, show banner
      if (err.response?.data?.code === 'EMAIL_NOT_VERIFIED') {
        toast.success('Saved as draft. Verify your email to submit.');
        navigate('/my-campaigns');
        return;
      }
      
      const info = describeSaveError(err);
      if (info.fieldErrors) setErrors(p => ({ ...p, ...info.fieldErrors }));
      setGlobalError(info.message);
      toast.error(info.message);
    } finally { 
      setSaving(false); 
      setSubmitting(false); 
    }
  };

  const s = STEPS[step];
  const isLast = step === STEPS.length - 1;
  const pct = Math.round(((step + 1) / STEPS.length) * 100);

  // ── step content ──────────────────────────────────────────────────────────
  const content = () => {
    switch (s.id) {

      case 'basics': return (
        <div className="space-y-7">
          <div>
            <Label required sub="This is the headline investors see first — make it specific and compelling.">Campaign Title</Label>
            <input value={form.title} onChange={e => set('title', e.target.value)}
              className={inp(errors.title)} maxLength={100}
              placeholder="e.g. SwiftPay — Instant cross-border remittance for West Africa" />
            <div className="flex justify-between mt-1.5">
              <Err msg={errors.title} />
              <span className="text-xs text-gray-300 ml-auto">{form.title.length}/100</span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label required>Category</Label>
              <select value={form.category} onChange={e => set('category', e.target.value)} className={inp(errors.category)}>
                <option value="">Pick one</option>
                {CATEGORIES.map(c => <option key={c}>{c}</option>)}
              </select>
              <Err msg={errors.category} />
            </div>
            <div>
              <Label required>City</Label>
              <div className="relative">
                <MapPin className="absolute left-3.5 top-3.5 h-4 w-4 text-gray-300" />
                <input value={form.location} onChange={e => set('location', e.target.value)}
                  className={inp(errors.location) + ' pl-10'} placeholder="Lagos" />
              </div>
              <Err msg={errors.location} />
            </div>
          </div>

          <div>
            <Label required sub="Where the business operates. Your campaign appears on that country's homepage.">Country of operation</Label>
            <select value={form.country} onChange={e => set('country', e.target.value)} className={inp(errors.country)}>
              {Object.values(countries || {}).map(c => <option key={c.code} value={c.name}>{c.name}</option>)}
            </select>
            <Err msg={errors.country} />
          </div>

          <div>
            <Label required sub="2–3 sentences shown on campaign cards. Hook investors immediately.">Short Description</Label>
            <RichEditor value={form.description} onChange={v => set('description', v)}
              placeholder="What does your startup do, who is it for, and why now?" minHeight={180} />
            <Err msg={errors.description} />
          </div>
        </div>
      );

      case 'problem': return (
        <div>
          <Label required sub="Use data and real examples. Name who is affected and what it costs them.">Problem Statement</Label>
          <RichEditor value={form.problemStatement} onChange={v => set('problemStatement', v)}
            placeholder="Describe the problem in depth. Who faces it? How widespread is it? What happens if it goes unsolved?" minHeight={480} />
          <Err msg={errors.problemStatement} />
        </div>
      );

      case 'solution': return (
        <div>
          <Label required sub="Explain how your product works and why your approach is better than alternatives.">Your Solution</Label>
          <RichEditor value={form.solution} onChange={v => set('solution', v)}
            placeholder="Walk investors through your product or service. How does it work? What makes it different?" minHeight={480} />
          <Err msg={errors.solution} />
        </div>
      );

      case 'market': return (
        <div className="space-y-8">
          <div>
            <Label sub="Market size, growth rate, target customers, and key trends.">Market Analysis</Label>
            <RichEditor value={form.marketAnalysis} onChange={v => set('marketAnalysis', v)}
              placeholder="How big is your market? Who are your customers? What trends are driving demand?" minHeight={320} />
          </div>
          <div>
            <Label sub="What makes you hard to copy? Patents, network effects, exclusive partnerships, etc.">Competitive Advantage</Label>
            <RichEditor value={form.competitiveAdvantage} onChange={v => set('competitiveAdvantage', v)}
              placeholder="Who are your competitors and why will you win against them?" minHeight={280} />
          </div>
        </div>
      );

      case 'business': return (
        <div className="space-y-8">
          <div>
            <Label sub="Revenue model, pricing, go-to-market strategy, and how funds will be used.">Business Plan</Label>
            <RichEditor value={form.businessPlan} onChange={v => set('businessPlan', v)}
              placeholder="How do you make money? What's your pricing? How will you spend the funds raised?" minHeight={320} />
          </div>
          <div>
            <Label sub="Years 1–3 revenue projections with key assumptions.">Financial Projections</Label>
            <RichEditor value={form.financialProjections} onChange={v => set('financialProjections', v)}
              placeholder="Share your revenue and growth projections. Include the assumptions behind the numbers." minHeight={280} />
          </div>
        </div>
      );

      case 'team': return (
        <div className="space-y-8">
          <div>
            <Label sub="Relevant experience, past wins, and why you're the right team for this.">Team Information</Label>
            <RichEditor value={form.teamInformation} onChange={v => set('teamInformation', v)}
              placeholder="Introduce your founding team. What makes you uniquely qualified to execute this?" minHeight={320} />
          </div>
          <div>
            <Label sub="Be honest — investors respect founders who've thought through what could go wrong.">Risks & Challenges</Label>
            <RichEditor value={form.risksAndChallenges} onChange={v => set('risksAndChallenges', v)}
              placeholder="What are the biggest risks? How do you plan to mitigate them?" minHeight={280} />
          </div>
        </div>
      );

      case 'media': return (
        <div className="space-y-8">
          <div>
            <Label sub="Shown on every campaign card. High-quality, relevant to your product.">Cover Image</Label>
            <ImageUploadZone
              value={mainImageFile || mainImage}
              onChange={f => { if (f) { setMainImageFile(f); setMainImage(previewSrc(f)); } }}
              onRemove={() => { setMainImageFile(null); setMainImage(null); }}
            />
          </div>
          <div>
            <Label sub="Product shots, team photos, traction screenshots — up to 8 images.">Gallery Images</Label>
            <ImageUploadZone
              multiple
              compact
              value={[...galleryImages, ...galleryFiles]}
              onChange={files => {
                // 8 images total, counting the ones already saved
                const room = Math.max(0, 8 - galleryImages.length);
                setGalleryFiles(p => [...p, ...files].slice(0, room));
                if (galleryImages.length + galleryFiles.length + files.length > 8) toast('Gallery holds up to 8 images');
              }}
              onRemove={async i => {
                if (i >= galleryImages.length) {
                  setGalleryFiles(p => p.filter((_, idx) => idx !== i - galleryImages.length));
                  return;
                }
                // A saved image: delete it on the server, then drop it from the list
                const img = galleryImages[i];
                const cId = liveCampaignIdRef.current;
                if (!img?.id || !cId) {
                  setGalleryImages(p => p.filter((_, idx) => idx !== i));
                  return;
                }
                try {
                  await ApiService.delete(buildApiUrl(`/campaigns/${cId}/images/${img.id}`));
                  setGalleryImages(p => p.filter((_, idx) => idx !== i));
                } catch (err) {
                  toast.error(err.response?.data?.message || 'Could not remove that image');
                }
              }}
            />
          </div>
          <div>
            <Label sub="YouTube, Vimeo, or any direct video link. Pitch video, product demo, etc.">Video Links</Label>
            <VideoList videos={videos} onChange={setVideos} />
          </div>
        </div>
      );

      case 'documents': return (
        <div>
          <Label sub="Links to pitch decks, whitepapers, financial models, or other resources that help investors understand your business better.">Supporting Documents</Label>
          <DocumentUploadZone documents={documents} onChange={setDocuments} />
        </div>
      );

      case 'funding': return (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <Label required sub="Total amount you need to raise.">Target Amount ({country.currencySymbol})</Label>
              <div className="relative">
                <span className="absolute left-4 top-3.5 text-gray-400 text-sm font-medium">{country.currencySymbol}</span>
                <input value={form.targetAmount}
                  onChange={e => set('targetAmount', e.target.value)}
                  onBlur={e => set('targetAmount', fmtNum(e.target.value))}
                  className={inp(errors.targetAmount) + ' pl-8'} placeholder="5,000,000" />
              </div>
              <Err msg={errors.targetAmount} />
            </div>
            <div>
              <Label required sub="Smallest amount an investor can contribute.">Minimum Investment ({country.currencySymbol})</Label>
              <div className="relative">
                <span className="absolute left-4 top-3.5 text-gray-400 text-sm font-medium">{country.currencySymbol}</span>
                <input value={form.minimumInvestment}
                  onChange={e => set('minimumInvestment', e.target.value)}
                  onBlur={e => set('minimumInvestment', fmtNum(e.target.value))}
                  className={inp(errors.minimumInvestment) + ' pl-8'} placeholder="50,000" />
              </div>
              <Err msg={errors.minimumInvestment} />
            </div>
            <div>
              <Label sub="Optional cap per investor.">Maximum Investment ({country.currencySymbol})</Label>
              <div className="relative">
                <span className="absolute left-4 top-3.5 text-gray-400 text-sm font-medium">{country.currencySymbol}</span>
                <input value={form.maximumInvestment}
                  onChange={e => set('maximumInvestment', e.target.value)}
                  onBlur={e => set('maximumInvestment', fmtNum(e.target.value))}
                  className={inp(false) + ' pl-8'} placeholder="No cap" />
              </div>
            </div>
            <div>
              <Label required sub="The clock starts when Darb approves your campaign.">Campaign Length</Label>
              <div className="relative">
                <Calendar className="absolute left-3.5 top-3.5 h-4 w-4 text-gray-300" />
                <select value={form.durationDays} onChange={e => set('durationDays', e.target.value)}
                  className={inp(errors.durationDays) + ' pl-10'}>
                  {[30, 45, 60, 90, 120, 180].map(d => <option key={d} value={String(d)}>{d} days</option>)}
                </select>
              </div>
              <p className="mt-1.5 text-xs text-gray-400">
                If approved today, it would close on{' '}
                {new Date(Date.now() + (parseInt(form.durationDays, 10) || 60) * 864e5)
                  .toLocaleDateString('en-NG', { day: 'numeric', month: 'short', year: 'numeric' })}.
              </p>
              <Err msg={errors.durationDays} />
            </div>
          </div>

          {/* milestones */}
          <div className="pt-4 border-t border-gray-100">
            <Label sub="Break your goal into stages. Investors see exactly how their money will be used.">Funding Milestones</Label>
            <div className="space-y-3 mt-3">
              {milestones.map((m, i) => (
                <div key={i} className="bg-gray-50 border border-gray-100 rounded-2xl p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Milestone {i + 1}</span>
                    {milestones.length > 1 && (
                      <button type="button" onClick={() => setMilestones(p => p.filter((_, idx) => idx !== i))}
                        className="text-gray-300 hover:text-red-500 transition p-1 rounded-lg hover:bg-red-50">
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="col-span-2">
                      <input value={m.title}
                        onChange={e => setMilestones(p => p.map((x, idx) => idx === i ? { ...x, title: e.target.value } : x))}
                        className={inp(false)} placeholder="Milestone title, e.g. MVP Launch" />
                    </div>
                    <div className="relative">
                      <span className="absolute left-4 top-3.5 text-gray-400 text-sm">{country.currencySymbol}</span>
                      <input value={m.amount}
                        onChange={e => setMilestones(p => p.map((x, idx) => idx === i ? { ...x, amount: e.target.value } : x))}
                        className={inp(false) + ' pl-8'} placeholder="Amount" />
                    </div>
                    <input type="date" value={m.targetDate}
                      onChange={e => setMilestones(p => p.map((x, idx) => idx === i ? { ...x, targetDate: e.target.value } : x))}
                      className={inp(false)} />
                    <div className="col-span-2">
                      <textarea value={m.description} rows={2}
                        onChange={e => setMilestones(p => p.map((x, idx) => idx === i ? { ...x, description: e.target.value } : x))}
                        className={inp(false) + ' resize-none'} placeholder="What will be delivered at this milestone?" />
                    </div>
                  </div>
                </div>
              ))}
              {milestones.length < 8 && (
                <button type="button" onClick={() => setMilestones(p => [...p, emptyMs()])}
                  className="flex items-center gap-2 text-sm text-primary-600 font-medium hover:text-primary-700 transition w-full justify-center py-3 border-2 border-dashed border-gray-200 rounded-2xl hover:border-primary-300 hover:bg-primary-50/50">
                  <Plus className="h-4 w-4" /> Add milestone
                </button>
              )}
            </div>
          </div>
        </div>
      );

      default: return null;
    }
  };

  return (
    <AnimatePresence mode="wait">
      {showSuccess ? (
        <motion.div
          key="success"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.3 }}
          className="min-h-screen bg-gradient-to-b from-primary-50 via-white to-gray-50 flex flex-col items-center justify-center px-4 py-10 relative overflow-hidden"
        >
          {/* Confetti */}
          <Confetti
            width={typeof window !== 'undefined' ? window.innerWidth : 400}
            height={typeof window !== 'undefined' ? window.innerHeight : 600}
            numberOfPieces={150}
            recycle={false}
            colors={['#16a34a', '#22c55e', '#86efac', '#dcfce7', '#f0fdf4']}
          />

          <div className="max-w-md w-full text-center space-y-6 relative z-10">
            {/* Lottie Animation */}
            <FadeIn variant="scaleIn" duration={0.6}>
              <div className="h-32 flex items-center justify-center">
                <LottiePlayer
                  src="/animations/success-check.json"
                  autoPlay={true}
                  loop={false}
                  className="w-full h-full"
                />
              </div>
            </FadeIn>

            {/* Success Message */}
            <FadeIn variant="fadeIn" duration={0.6} delay={0.2}>
              <div>
                <h2 className="text-3xl font-bold text-gray-900 mb-2">Submitted for review</h2>
                <p className="text-gray-600 leading-relaxed">
                  We'll let you know once an admin approves it.
                </p>
              </div>
            </FadeIn>

            {/* CTA Button */}
            <FadeIn variant="slideUp" duration={0.6} delay={0.4}>
              <button
                type="button"
                onClick={() => navigate('/dashboard')}
                className="w-full px-6 py-3 rounded-xl bg-primary-600 text-white font-semibold hover:bg-primary-700 transition shadow-md"
              >
                Go to dashboard
              </button>
            </FadeIn>
          </div>
        </motion.div>
      ) : (
        <div key={`step-${s.id}`} className="min-h-screen bg-gray-50 flex flex-col">
          {/* ── top progress bar ── */}
          <div className="h-1 bg-gray-100 fixed top-0 left-0 right-0 z-50">
            <div className="h-full bg-primary-500 transition-all duration-500" style={{ width: `${pct}%` }} />
          </div>

          <div className="flex flex-1 pt-1">
            {/* ── left sidebar ── */}
            <aside className="hidden lg:flex flex-col w-64 xl:w-72 flex-shrink-0 bg-white border-r border-gray-100 min-h-screen px-5 py-10 sticky top-0 h-screen overflow-y-auto">
              <div className="mb-8">
                <p className="text-xs font-semibold text-gray-400 uppercase tracking-widest mb-0.5">
                  {mode === 'edit' ? 'Editing Campaign' : 'New Campaign'}
                </p>
                <p className="text-xs text-gray-400">{pct}% complete</p>
              </div>

              <nav className="space-y-0.5 flex-1">
                {STEPS.map((st, i) => {
                  const active = i === step;
                  const reachable = i <= furthest;
                  // A tick means the step's required fields are actually filled, not just visited
                  const complete = reachable && !active && Object.keys(validate(i)).length === 0;
                  const needsWork = reachable && !active && !complete;
                  return (
                    <button key={st.id} type="button"
                      onClick={() => jumpTo(i)}
                      disabled={!reachable}
                      title={needsWork ? 'Some required fields here are empty' : undefined}
                      className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left transition-all
                        ${active ? 'bg-primary-50 text-primary-800' : reachable ? 'text-gray-600 hover:bg-gray-50 cursor-pointer' : 'text-gray-300 cursor-default'}`}>
                      <div className={`w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0 text-xs font-bold transition-all
                        ${complete ? 'bg-primary-500 text-white' : active ? 'bg-primary-700 text-white' : needsWork ? 'bg-amber-100 text-amber-700' : 'bg-gray-100 text-gray-300'}`}>
                        {complete ? <Check className="h-3 w-3" /> : needsWork ? '!' : i + 1}
                      </div>
                      <span className={`text-sm font-medium ${active ? 'text-primary-800' : ''}`}>{st.label}</span>
                    </button>
                  );
                })}
              </nav>

              {/* save draft shortcut */}
              <div className="mt-8 pt-6 border-t border-gray-100 space-y-2">
                {/* Don't show manual save button for rejected campaigns — auto-save is disabled there */}
                <button type="button" onClick={() => save(true)} disabled={saving}
                  className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl border border-gray-200 text-sm text-gray-500 hover:bg-gray-50 hover:text-gray-700 transition disabled:opacity-40">
                  {saving ? <DarbLoader size={14} variant="spinner" /> : <Save className="h-3.5 w-3.5" />}
                  Save draft
                </button>
                <div className="flex justify-center">
                  <SaveStatusIndicator
                    isSaving={autoSaveStatus.isSaving}
                    lastSaved={autoSaveStatus.lastSaved}
                    error={autoSaveStatus.error}
                  />
                </div>
              </div>
            </aside>

            {/* ── main content ── */}
            <main className="flex-1 flex flex-col min-h-screen">
              {/* email verification banner */}
              {emailVerified === false && (
                <div className="bg-amber-50 border-b border-amber-200 px-4 sm:px-6 py-4 flex flex-col sm:flex-row items-start sm:items-center gap-4 sm:gap-6">
                  <Mail className="h-5 w-5 text-amber-600 flex-shrink-0 mt-0.5 sm:mt-0" />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-amber-900">
                      Verify your email to submit this campaign. You can keep writing and saving drafts in the meantime.
                    </p>
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0 flex-wrap">
                    <button
                      type="button"
                      onClick={handleResendVerification}
                      disabled={verificationCooldown > 0}
                      className="whitespace-nowrap px-3 py-2 text-xs font-medium text-amber-700 bg-white border border-amber-200 rounded-lg hover:bg-amber-50 disabled:opacity-50 transition"
                    >
                      {verificationCooldown > 0 ? `Resend (${verificationCooldown}s)` : 'Resend'}
                    </button>
                    <button
                      type="button"
                      onClick={handleVerified}
                      className="whitespace-nowrap px-3 py-2 text-xs font-medium text-white bg-amber-600 rounded-lg hover:bg-amber-700 transition"
                    >
                      I've verified
                    </button>
                    <button
                      type="button"
                      onClick={handleSaveDraftAndVerify}
                      disabled={saving}
                      className="whitespace-nowrap px-3 py-2 text-xs font-medium text-white bg-primary-600 rounded-lg hover:bg-primary-700 disabled:opacity-50 transition"
                    >
                      {saving ? 'Saving...' : 'Save & verify'}
                    </button>
                  </div>
                </div>
              )}

              {/* mobile step bar */}
              <div className="lg:hidden flex items-center gap-3 px-4 py-3 bg-white border-b border-gray-100 sticky top-1 z-40">
                <span className="text-xs text-gray-400 font-medium whitespace-nowrap">{step + 1}/{STEPS.length}</span>
                <div className="flex-1 bg-gray-100 rounded-full h-1.5 overflow-hidden">
                  <div className="bg-primary-500 h-full rounded-full transition-all" style={{ width: `${pct}%` }} />
                </div>
                <span className="text-xs font-semibold text-gray-600 whitespace-nowrap">{s.label}</span>
              </div>

              <div className="flex-1 max-w-2xl w-full mx-auto px-4 sm:px-6 py-10 lg:py-14">
                {/* step heading with animation */}
                <AnimatePresence mode="wait">
                  <motion.div
                    key={`heading-${s.id}`}
                    initial={{ opacity: 0, x: 24 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -24 }}
                    transition={{ duration: 0.3, ease: 'easeOut' }}
                    className="mb-8"
                  >
                    <p className={`text-xs font-semibold text-primary-600 uppercase tracking-widest mb-2 ${furthest > 0 ? 'hidden lg:block' : ''}`}>
                      Step {step + 1} of {STEPS.length} · {s.label}
                    </p>
                    {furthest > 0 && (
                      // Mobile has no sidebar: let people jump between reached steps from here
                      <select
                        value={step}
                        onChange={e => jumpTo(Number(e.target.value))}
                        aria-label="Jump to step"
                        className="lg:hidden mb-2 -ml-1 bg-transparent border-0 p-1 pr-7 text-xs font-semibold text-primary-600 uppercase tracking-widest focus:ring-1 focus:ring-primary-500 rounded"
                      >
                        {STEPS.map((st, i) => (
                          <option key={st.id} value={i} disabled={i > furthest}>
                            Step {i + 1} of {STEPS.length} · {st.label}
                          </option>
                        ))}
                      </select>
                    )}
                    <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 leading-tight">{s.title}</h1>
                    <p className="text-gray-500 mt-2 text-sm leading-relaxed max-w-lg">{s.description}</p>
                  </motion.div>
                </AnimatePresence>

                {/* global error */}
                {globalError && (
                  <div className="mb-6 flex items-start gap-3 p-4 bg-red-50 border border-red-100 rounded-2xl text-red-700">
                    <AlertCircle className="h-5 w-5 flex-shrink-0 mt-0.5" />
                    <p className="text-sm font-medium">{globalError}</p>
                  </div>
                )}

                {/* step content with stagger animation */}
                <AnimatePresence mode="wait">
                  <motion.div
                    key={`content-${s.id}`}
                    initial={{ opacity: 0, x: 24 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -24 }}
                    transition={{ duration: 0.3, ease: 'easeOut' }}
                  >
                    <FadeIn variant="fadeIn" duration={0.4}>
                      {content()}
                    </FadeIn>
                  </motion.div>
                </AnimatePresence>

                {/* navigation */}
                <div className="flex items-center justify-between mt-10 pt-6 border-t border-gray-100">
                  <button type="button" onClick={goBack} disabled={step === 0}
                    className="flex items-center gap-2 px-5 py-3 rounded-xl text-gray-500 hover:text-gray-800 hover:bg-gray-100 disabled:opacity-0 transition text-sm font-medium">
                    <ChevronLeft className="h-4 w-4" /> Back
                  </button>

                  <div className="flex items-center gap-3">
                    {/* mobile save draft */}
                    <button type="button" onClick={() => save(true)} disabled={saving}
                      className="lg:hidden flex items-center gap-1.5 px-4 py-3 rounded-xl border border-gray-200 text-gray-500 text-sm font-medium hover:bg-gray-50 disabled:opacity-40 transition">
                      {saving ? <DarbLoader size={14} variant="spinner" /> : <Save className="h-3.5 w-3.5" />}
                      Draft
                    </button>

                    {/* mobile auto-save indicator */}
                    <span className="lg:hidden">
                      <SaveStatusIndicator
                        isSaving={autoSaveStatus.isSaving}
                        lastSaved={autoSaveStatus.lastSaved}
                        error={autoSaveStatus.error}
                      />
                    </span>

                    {isLast ? (
                      <button type="button" onClick={() => save(false)} 
                        disabled={submitting || saving || !emailVerified}
                        title={!emailVerified ? 'Verify your email to submit' : ''}
                        className="flex items-center gap-2 px-6 py-3 rounded-xl bg-primary-600 text-white font-semibold hover:bg-primary-700 disabled:opacity-50 disabled:cursor-not-allowed transition shadow-sm text-sm"
                      >
                        {submitting
                          ? <DarbLoader size={16} variant="spinner" />
                          : <Send className="h-4 w-4" />}
                        {mode === 'edit' ? 'Submit for Approval' : 'Submit Campaign'}
                      </button>
                    ) : (
                      <button type="button" onClick={goNext}
                        className="flex items-center gap-2 px-6 py-3 rounded-xl bg-primary-600 text-white font-semibold hover:bg-primary-700 transition shadow-sm text-sm">
                        Continue <ArrowRight className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </main>
          </div>
        </div>
      )}
    </AnimatePresence>
  );
};

export default CampaignEditor;