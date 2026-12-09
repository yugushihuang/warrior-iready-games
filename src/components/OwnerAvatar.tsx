import { useEffect, useState } from 'react';
import { REAL_JESSICA_STAND_IMG } from '../data/catHouseData';
import { OwnerProfile } from '../data/ownerAvatarData';
import {
  composeOwnerAvatar,
  DEFAULT_JESSICA_REAL_PHOTO,
  getFallbackOwnerArtUrl,
} from '../utils/ownerAvatarCompositor';

interface OwnerAvatarProps {
  profile: Pick<
    OwnerProfile,
    | 'name'
    | 'hairStyle'
    | 'hairColor'
    | 'skinTone'
    | 'topId'
    | 'bottomId'
    | 'accessoryId'
    | 'customPhotoUrl'
  >;
  variant?: 'portrait' | 'full';
  preferDollCompositor?: boolean;
  className?: string;
}

/**
 * Displays Jessica's softly AI-stylized photo in circular portraits, our Pixar-3D Jessica
 * render for her classic den look, and seamlessly fitted Boutique outfits in the dressing room!
 */
export function OwnerAvatar({
  profile,
  variant = 'portrait',
  preferDollCompositor = false,
  className = 'h-full w-full',
}: OwnerAvatarProps) {
  const realPhotoSrc = profile.customPhotoUrl || DEFAULT_JESSICA_REAL_PHOTO;
  const isClassicPixarLook =
    !preferDollCompositor &&
    profile.topId === 'white_tee' &&
    profile.bottomId === 'denim_flare' &&
    profile.hairStyle === 'bob_bangs' &&
    profile.hairColor === 'espresso' &&
    profile.accessoryId === 'none' &&
    (profile.skinTone === 'porcelain' || profile.skinTone === 'warm_ivory');

  const fallbackUrl = isClassicPixarLook
    ? REAL_JESSICA_STAND_IMG
    : getFallbackOwnerArtUrl(profile);
  const [rendered, setRendered] = useState<{
    fullUrl: string;
    portraitUrl: string;
  } | null>(null);

  useEffect(() => {
    if (variant === 'portrait' || isClassicPixarLook) return;
    let active = true;
    composeOwnerAvatar(
      {
        hairStyle: profile.hairStyle,
        hairColor: profile.hairColor,
        skinTone: profile.skinTone,
        topId: profile.topId,
        bottomId: profile.bottomId,
        accessoryId: profile.accessoryId,
      },
      realPhotoSrc
    )
      .then((res) => {
        if (active) setRendered(res);
      })
      .catch(() => {
        if (active) setRendered(null);
      });

    return () => {
      active = false;
    };
  }, [
    variant,
    isClassicPixarLook,
    realPhotoSrc,
    profile.hairStyle,
    profile.hairColor,
    profile.skinTone,
    profile.topId,
    profile.bottomId,
    profile.accessoryId,
  ]);

  if (variant === 'portrait') {
    return (
      <img
        src={realPhotoSrc}
        alt={`${profile.name}`}
        referrerPolicy="no-referrer"
        draggable={false}
        className={`${className} object-cover object-[50%_36%] select-none`}
      />
    );
  }

  if (isClassicPixarLook) {
    return (
      <img
        src={REAL_JESSICA_STAND_IMG}
        alt={`${profile.name} standing`}
        draggable={false}
        className={`${className} object-contain object-bottom mix-blend-multiply drop-shadow-[0_6px_12px_rgba(41,33,48,0.12)] select-none`}
      />
    );
  }

  return (
    <img
      src={rendered ? rendered.fullUrl : fallbackUrl}
      alt={`${profile.name} standing`}
      draggable={false}
      className={`${className} object-contain object-bottom drop-shadow-[0_6px_12px_rgba(41,33,48,0.12)] select-none ${
        rendered ? '' : 'mix-blend-multiply'
      }`}
    />
  );
}
