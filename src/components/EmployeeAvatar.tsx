import React, { useEffect, useState } from 'react';
import {
  extractDriveFileId,
  getDriveThumbnailUrl,
  getInitials,
} from '../types/employee';
import { fetchDriveImageBlobUrl } from '../lib/googleWorkspaceApi';

interface EmployeeAvatarProps {
  name: string;
  linkfoto?: string;
  accessToken?: string | null;
  sizeClass?: string;
}

export const EmployeeAvatar: React.FC<EmployeeAvatarProps> = ({
  name,
  linkfoto,
  accessToken,
  sizeClass = 'w-10 h-10 text-xs',
}) => {
  const [imgSrc, setImgSrc] = useState<string>('');
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let revokedUrl: string | null = null;
    let active = true;

    setFailed(false);
    const thumb = getDriveThumbnailUrl(linkfoto);
    if (!thumb) {
      setImgSrc('');
      return;
    }

    setImgSrc(thumb);

    const fileId = extractDriveFileId(linkfoto);
    if (accessToken && fileId) {
      fetchDriveImageBlobUrl(accessToken, fileId).then((blobUrl) => {
        if (!active) {
          if (blobUrl) URL.revokeObjectURL(blobUrl);
          return;
        }
        if (blobUrl) {
          revokedUrl = blobUrl;
          setImgSrc(blobUrl);
          setFailed(false);
        }
      });
    }

    return () => {
      active = false;
      if (revokedUrl) URL.revokeObjectURL(revokedUrl);
    };
  }, [linkfoto, accessToken]);

  const initials = getInitials(name);

  if (!imgSrc || failed) {
    return (
      <div
        className={`${sizeClass} rounded-full bg-teal-50 text-teal-800 border border-slate-200 font-semibold flex items-center justify-center shrink-0 select-none`}
        aria-label={name}
      >
        {initials}
      </div>
    );
  }

  return (
    <div
      className={`${sizeClass} rounded-full bg-slate-100 border border-slate-200 overflow-hidden shrink-0 flex items-center justify-center`}
    >
      <img
        src={imgSrc}
        alt={`Foto ${name}`}
        referrerPolicy="no-referrer"
        className="w-full h-full object-cover"
        onError={() => setFailed(true)}
      />
    </div>
  );
};
