import React, { useState } from 'react';
import { buildImageUrl } from '../../config/apiUrl';
import DraftCover from './DraftCover';

/**
 * CampaignImage - intelligently renders campaign images or falls back to draft cover
 * Props:
 *   - campaign: campaign object (needs id, title, category, status, readiness)
 *   - className: container classes
 *   - imgClassName: image element classes
 *   - variant: 'card' | 'hero' (passed to DraftCover)
 *   - hideTitle: boolean (passed to DraftCover, hides the title overlay)
 *   - alt: alt text for image
 */
const CampaignImage = ({
  campaign,
  className = '',
  imgClassName = 'w-full h-full object-cover',
  variant = 'card',
  hideTitle = false,
  alt = 'Campaign image',
}) => {
  const [imageError, setImageError] = useState(false);
  const [imageLoaded, setImageLoaded] = useState(false);

  // Resolve image URL from campaign object
  const resolveImageUrl = () => {
    if (!campaign) return null;
    
    const rawUrl =
      campaign.mainImageUrl ||
      campaign.main_image_url ||
      campaign.coverImage ||
      campaign.cover_image ||
      campaign.image;

    if (!rawUrl) return null;

    // If it's already a full URL, return as-is
    if (typeof rawUrl === 'string' && (rawUrl.startsWith('http://') || rawUrl.startsWith('https://'))) {
      return rawUrl;
    }

    // If it's a path, build the full URL
    if (typeof rawUrl === 'string') {
      return buildImageUrl(rawUrl);
    }

    return null;
  };

  const imageUrl = resolveImageUrl();
  const readinessPercent = campaign?.readiness?.percent;

  // If we have a valid image URL, try to render it
  if (imageUrl) {
    return (
      <div className={`relative overflow-hidden ${className}`}>
        <img
          src={imageUrl}
          alt={alt}
          className={imgClassName}
          onError={() => setImageError(true)}
          onLoad={() => setImageLoaded(true)}
        />
        {/* Fallback if image fails to load */}
        {imageError && (
          <div className="absolute inset-0 w-full h-full">
            <DraftCover
              campaign={campaign}
              percent={readinessPercent}
              variant={variant}
              hideTitle={hideTitle}
              className="w-full h-full"
            />
          </div>
        )}
      </div>
    );
  }

  // No image URL, show draft cover
  return (
    <div className={`${className}`}>
      <DraftCover
        campaign={campaign}
        percent={readinessPercent}
        variant={variant}
        hideTitle={hideTitle}
        className="w-full h-full"
      />
    </div>
  );
};

export default CampaignImage;
