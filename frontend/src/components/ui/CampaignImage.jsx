import { useEffect, useState } from 'react';
import { buildImageUrl } from '../../config/apiUrl';
import DraftCover from './DraftCover';

const resolveUrl = (campaign) => {
  const raw =
    campaign?.mainImageUrl ||
    campaign?.main_image_url ||
    campaign?.coverImage ||
    campaign?.cover_image ||
    campaign?.image;
  if (!raw || typeof raw !== 'string') return null;
  return /^(https?:|data:|blob:)/i.test(raw) ? raw : buildImageUrl(raw);
};

/**
 * Renders the campaign's cover image, or the blueprint DraftCover when there is
 * no image or it fails to load. Always fills its parent.
 *
 * Props: campaign, className, imgClassName, variant ('card' | 'hero'), alt, hideTitle, showStamp
 */
const CampaignImage = ({
  campaign,
  className = '',
  imgClassName = 'h-full w-full object-cover',
  variant = 'card',
  alt,
  hideTitle = false,
  showStamp,
}) => {
  const url = resolveUrl(campaign);
  const [failed, setFailed] = useState(false);

  // A new URL deserves a fresh attempt
  useEffect(() => { setFailed(false); }, [url]);

  const cover = (
    <DraftCover
      campaign={campaign}
      percent={campaign?.readiness?.percent}
      variant={variant}
      hideTitle={hideTitle}
      showStamp={showStamp}
    />
  );

  return (
    <div className={`relative h-full w-full overflow-hidden ${className}`}>
      {url && !failed ? (
        <img
          src={url}
          alt={alt || campaign?.title || 'Campaign cover'}
          loading="lazy"
          className={imgClassName}
          onError={() => setFailed(true)}
        />
      ) : (
        cover
      )}
    </div>
  );
};

export default CampaignImage;