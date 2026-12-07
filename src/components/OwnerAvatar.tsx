import { useEffect, useState } from 'react';
import { OwnerProfile } from '../data/ownerAvatarData';
import {
  composeOwnerAvatar,
  getFallbackOwnerArtUrl,
} from '../utils/ownerAvatarCompositor';

interface OwnerAvatarProps {
  profile: Pick<
    OwnerProfile,
    'name' | 'hairStyle' | 'hairColor' | 'skinTone' | 'topId' | 'bottomId' | 'accessoryId'
  >;
  variant?: 'portrait' | 'full';
  className?: string;
}

/**
 * Renders the warm, realistic colored-pencil children's-book illustration of Jessica
 * (or the player's customized character), dynamically compositing hairstyles, hair colors,
 * skin tones, tops (Basic White/Black Tees, Cardigans, Hoodies, Sweaters), bottoms
 * (Classic Denim Flare Pants, Black Flare Pants, Wide-Leg, Pleated Skirts, Overalls),
 * and hair accessories with transparent backgrounds in both portrait and full-body views!
 */
export function OwnerAvatar({
  profile,
  variant = 'portrait',
  className = 'h-full w-full',
}: OwnerAvatarProps) {
  const fallbackUrl = getFallbackOwnerArtUrl(profile);
  const [rendered, setRendered] = useState<{
    fullUrl: string;
    portraitUrl: string;
  } | null>(null);

  useEffect(() => {
    let active = true;
    composeOwnerAvatar({
      hairStyle: profile.hairStyle,
      hairColor: profile.hairColor,
      skinTone: profile.skinTone,
      topId: profile.topId,
      bottomId: profile.bottomId,
      accessoryId: profile.accessoryId,
    })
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
    profile.hairStyle,
    profile.hairColor,
    profile.skinTone,
    profile.topId,
    profile.bottomId,
    profile.accessoryId,
  ]);

  if (variant === 'portrait') {
    if (rendered) {
      return (
        <img
          src={rendered.portraitUrl}
          alt={`${profile.name}'s portrait`}
          draggable={false}
          className={`${className} object-cover object-top select-none`}
        />
      );
    }
    return (
      <img
        src={fallbackUrl}
        alt={`${profile.name}'s portrait`}
        draggable={false}
        className={`${className} object-cover object-[50%_12%] scale-[1.35] select-none`}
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
