
import React from 'react';
import type { EnrichedBlogPost } from '../types/types.ts';

interface BlogCardProps {
  post: EnrichedBlogPost;
  onSelectPost: (slug: string) => void;
}

export const BlogCard: React.FC<BlogCardProps> = ({ post, onSelectPost }) => {
  return (
    <div
      className="app-card relative w-full h-full cursor-pointer group"
      onClick={() => onSelectPost(post.slug)}
      style={{ 
        borderRadius: '16px',
        transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
        overflow: 'hidden'
      }}
    >
      <div
        className="absolute inset-0 w-full h-full bg-cover bg-center transition-transform duration-500 ease-in-out group-hover:scale-105"
        style={{ backgroundImage: `url(${post.coverImageURL})` }}
        aria-hidden="true"
      />
      <div 
        className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/40 to-transparent transition-opacity duration-300 group-hover:from-black/80" 
        aria-hidden="true" 
      />
      <div className="relative mt-auto text-white z-10" style={{ padding: 'var(--space-3)' }}>
        <p 
          className="font-semibold uppercase tracking-widest text-white/80 mb-2 font-sans"
          style={{ 
            fontSize: 'var(--font-size-xs)', 
            marginBottom: 'var(--space-1)',
            fontWeight: 'var(--font-semibold)'
          }}
        >
          {post.category}
        </p>
        <h3 
          className="font-bold font-sans text-white line-clamp-3 leading-tight group-hover:text-white/90 transition-colors duration-200"
          style={{ 
            fontSize: 'var(--font-size-xl)', 
            lineHeight: 'var(--leading-tight)',
            fontWeight: 'var(--font-bold)'
          }}
        >
          {post.title}
        </h3>
      </div>
    </div>
  );
};
