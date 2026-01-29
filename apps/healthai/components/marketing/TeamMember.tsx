import { Linkedin, User } from "lucide-react";
import Image from "next/image";

export interface TeamMemberProps {
  name: string;
  role: string;
  bio: string;
  photo?: string;
  linkedin?: string;
}

export function TeamMember({
  name,
  role,
  bio,
  photo,
  linkedin,
}: TeamMemberProps) {
  return (
    <div className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-2xl p-6 hover:bg-white/10 transition-all duration-300 group">
      {/* Photo */}
      <div className="relative w-32 h-32 mx-auto mb-4 rounded-full overflow-hidden bg-gradient-to-br from-[#FF6B35] to-[#4ECDC4] p-1">
        <div className="w-full h-full rounded-full overflow-hidden bg-[#1E3A5F] flex items-center justify-center">
          {photo ? (
            <Image
              src={photo}
              alt={name}
              width={128}
              height={128}
              className="w-full h-full object-cover"
            />
          ) : (
            <User className="h-16 w-16 text-white/50" />
          )}
        </div>
      </div>

      {/* Name and Role */}
      <div className="text-center mb-4">
        <h3 className="text-xl font-bold text-white mb-1">{name}</h3>
        <p className="text-[#FF6B35] font-medium text-sm">{role}</p>
      </div>

      {/* Bio */}
      <p className="text-white/70 text-sm leading-relaxed text-center mb-4">
        {bio}
      </p>

      {/* LinkedIn Link */}
      {linkedin && (
        <div className="flex justify-center">
          <a
            href={linkedin}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 text-[#4ECDC4] hover:text-[#3DB8AE] transition-colors text-sm font-medium"
            aria-label={`${name}'s LinkedIn profile`}
          >
            <Linkedin className="h-4 w-4" />
            <span>Connect on LinkedIn</span>
          </a>
        </div>
      )}
    </div>
  );
}
