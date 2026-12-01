import React from 'react';
import { FileText, ExternalLink, Shield, Download, Link as LinkIcon } from 'lucide-react';

const DocumentsCard = ({ documents }) => {
  if (!documents || !Array.isArray(documents) || documents.length === 0) {
    return null;
  }

  // Handle both old format (with specific types) and new format (link/file)
  const getDocumentIcon = (doc) => {
    if (doc.type === 'link') {
      return LinkIcon;
    } else if (doc.type === 'file') {
      return FileText;
    }
    
    // Old format support
    switch (doc.type) {
      case 'registration':
        return Shield;
      case 'financial':
        return FileText;
      case 'pitch_deck':
        return FileText;
      case 'business_plan':
        return FileText;
      case 'legal':
        return FileText;
      default:
        return FileText;
    }
  };

  const getDocumentTypeLabel = (doc) => {
    // New format
    if (doc.type === 'link') {
      return 'External Link';
    } else if (doc.type === 'file') {
      return 'Document File';
    }
    
    // Old format support
    switch (doc.type) {
      case 'registration':
        return 'Business Registration';
      case 'financial':
        return 'Financial Statement';
      case 'pitch_deck':
        return 'Pitch Deck';
      case 'business_plan':
        return 'Business Plan';
      case 'legal':
        return 'Legal Document';
      default:
        return 'Document';
    }
  };

  const formatFileSize = (bytes) => {
    if (!bytes) return '';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  return (
    <div className="bg-white rounded-2xl p-6 md:p-8 border border-gray-100 shadow-sm">
      <div className="flex items-center gap-2 mb-6">
        <div className="p-2 rounded-lg bg-blue-100">
          <FileText className="h-4 w-4 text-blue-700" />
        </div>
        <h3 className="text-base font-semibold text-gray-900">Supporting Documents</h3>
      </div>

      <div className="space-y-3">
        {documents.map((doc, index) => {
          const Icon = getDocumentIcon(doc);
          const isLink = doc.type === 'link';
          const isFile = doc.type === 'file';
          const docUrl = doc.url || doc.link;

          if (!docUrl) return null;

          return (
            <a
              key={index}
              href={docUrl}
              target="_blank"
              rel="noopener noreferrer"
              download={isFile ? true : false}
              className="flex items-center gap-3 p-4 rounded-xl border border-gray-100 hover:border-blue-200 hover:bg-blue-50/50 transition-all group"
            >
              <div className="flex-shrink-0 w-10 h-10 rounded-lg bg-gray-50 group-hover:bg-blue-100 flex items-center justify-center transition">
                <Icon className="h-5 w-5 text-gray-600 group-hover:text-blue-700" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-medium text-gray-900 text-sm truncate group-hover:text-blue-700 transition">
                  {doc.name}
                </p>
                <p className="text-xs text-gray-500 mt-0.5">
                  {getDocumentTypeLabel(doc)} {isFile && doc.size && `• ${formatFileSize(doc.size)}`}
                </p>
              </div>
              {isFile ? (
                <Download className="h-4 w-4 text-gray-400 group-hover:text-blue-600 flex-shrink-0 transition" />
              ) : (
                <ExternalLink className="h-4 w-4 text-gray-400 group-hover:text-blue-600 flex-shrink-0 transition" />
              )}
            </a>
          );
        })}
      </div>

      <div className="mt-4 pt-4 border-t border-gray-100">
        <p className="text-xs text-gray-500 flex items-center gap-1.5">
          <FileText className="h-3.5 w-3.5 text-blue-500" />
          These documents have been provided by the campaign creator to support the campaign pitch
        </p>
      </div>
    </div>
  );
};

export default DocumentsCard;
