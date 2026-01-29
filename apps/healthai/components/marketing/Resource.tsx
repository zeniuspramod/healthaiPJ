"use client";

import { useState } from "react";
import { Calendar, Clock, User, Download, ExternalLink } from "lucide-react";
import { Button } from "@healthai/ui";
import { DownloadGateModal } from "./DownloadGateModal";

export interface ResourceProps {
  id: string;
  type: "blog" | "whitepaper" | "case_study" | "guide";
  title: string;
  description: string;
  author: string;
  publishedDate: string;
  readTime: string;
  category: string;
  thumbnail: string;
  downloadUrl?: string;
  requiresEmail: boolean;
}

const typeColors = {
  blog: "bg-[#4ECDC4]/10 text-[#4ECDC4] border-[#4ECDC4]/30",
  whitepaper: "bg-[#FF6B35]/10 text-[#FF6B35] border-[#FF6B35]/30",
  case_study: "bg-purple-500/10 text-purple-400 border-purple-500/30",
  guide: "bg-blue-500/10 text-blue-400 border-blue-500/30",
};

const typeLabels = {
  blog: "Blog Post",
  whitepaper: "Whitepaper",
  case_study: "Case Study",
  guide: "Guide",
};

export function Resource({
  id,
  type,
  title,
  description,
  author,
  publishedDate,
  readTime,
  category,
  thumbnail,
  downloadUrl,
  requiresEmail,
}: ResourceProps) {
  const [isModalOpen, setIsModalOpen] = useState(false);

  const handleAction = () => {
    if (downloadUrl) {
      if (requiresEmail) {
        // Open email capture modal
        setIsModalOpen(true);
      } else {
        window.open(downloadUrl, "_blank");
      }
    }
  };

  return (
    <>
      <div className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-xl overflow-hidden hover:bg-white/10 transition-all duration-300 group">
        {/* Thumbnail */}
        <div className="relative h-48 overflow-hidden">
          <img
            src={thumbnail}
            alt={title}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          />
          <div className="absolute top-4 left-4">
            <span
              className={`px-3 py-1 rounded-full text-xs font-semibold border ${typeColors[type]}`}
            >
              {typeLabels[type]}
            </span>
          </div>
        </div>

        {/* Content */}
        <div className="p-6">
          {/* Category */}
          <div className="text-[#4ECDC4] text-sm font-medium mb-2">
            {category}
          </div>

          {/* Title */}
          <h3 className="text-xl font-bold text-white mb-3 line-clamp-2 group-hover:text-[#FF6B35] transition-colors">
            {title}
          </h3>

          {/* Description */}
          <p className="text-white/70 text-sm mb-4 line-clamp-3">
            {description}
          </p>

          {/* Meta Information */}
          <div className="flex flex-wrap items-center gap-4 text-white/50 text-xs mb-4">
            <div className="flex items-center gap-1">
              <User className="w-3 h-3" />
              <span>{author}</span>
            </div>
            <div className="flex items-center gap-1">
              <Calendar className="w-3 h-3" />
              <span>{publishedDate}</span>
            </div>
            <div className="flex items-center gap-1">
              <Clock className="w-3 h-3" />
              <span>{readTime}</span>
            </div>
          </div>

          {/* Action Button */}
          {downloadUrl ? (
            <Button
              onClick={handleAction}
              className="w-full bg-[#FF6B35] hover:bg-[#E55A2B] text-white font-semibold"
            >
              {requiresEmail ? "Download" : "View Resource"}
              {requiresEmail ? (
                <Download className="w-4 h-4 ml-2" />
              ) : (
                <ExternalLink className="w-4 h-4 ml-2" />
              )}
            </Button>
          ) : (
            <Button
              onClick={() => window.open(`/resources/${id}`, "_blank")}
              className="w-full bg-white/10 hover:bg-white/20 text-white font-semibold border border-white/20"
            >
              Read More
              <ExternalLink className="w-4 h-4 ml-2" />
            </Button>
          )}
        </div>
      </div>

      {/* Download Gate Modal */}
      {downloadUrl && requiresEmail && (
        <DownloadGateModal
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          resourceId={id}
          resourceTitle={title}
          downloadUrl={downloadUrl}
        />
      )}
    </>
  );
}
