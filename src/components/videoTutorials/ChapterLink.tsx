'use client';

import type { MouseEvent, ReactNode } from 'react';

interface ChapterLinkProps {
  /** The id of the course's player (VideoEmbed). */
  playerId: string;
  /** The player's address starting at this chapter, built on the server so no video data ships to the browser. */
  embedUrl: string;
  /** The chapter's start, in whole seconds. */
  second: number;
  className?: string;
  children: ReactNode;
}

/**
 * A chapter in a course's chapter list. Tapping it plays the course video from that chapter
 * in the player on the page. Without JavaScript the link still works: it opens the page with
 * ?t=<seconds>, and the page starts the player there.
 */
export function ChapterLink({
  playerId,
  embedUrl,
  second,
  className,
  children,
}: ChapterLinkProps) {
  function play(event: MouseEvent<HTMLAnchorElement>) {
    const player = document.getElementById(playerId);
    if (!(player instanceof HTMLIFrameElement)) return;
    event.preventDefault();
    player.src = embedUrl;
    const box = player.getBoundingClientRect();
    if (box.top < 0 || box.bottom > window.innerHeight) {
      player.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    window.history.replaceState(null, '', `?t=${second}`);
  }

  return (
    <a href={`?t=${second}#${playerId}`} onClick={play} className={className}>
      {children}
    </a>
  );
}
