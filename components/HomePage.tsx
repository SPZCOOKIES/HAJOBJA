
import React, { useMemo, useState, useRef, useEffect } from 'react';
import { UniversalSearchBar } from './UniversalSearchBar.tsx';
import type { View, Job, HelperProfile, User, SearchResultItem, JobCategory, EnrichedWebboardPost, EnrichedBlogPost } from '../types/types.ts';
import { UserRole } from '../types/types.ts';
import type { NavigateFunction } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useJobs } from '../hooks/useJobs.ts';
import { useHelpers } from '../hooks/useHelpers.ts';
import { useUsers } from '../hooks/useUsers.ts';
import { useWebboard } from '../hooks/useWebboard.ts';
import { useBlog } from '../hooks/useBlog.ts';
import { JobCard } from './JobCard.tsx';
import { HelperCard } from './HelperCard.tsx';
import { WebboardPostCard } from './WebboardPostCard.tsx';
import { BlogCard } from './BlogCard.tsx';
import { useAuth } from '../context/AuthContext.tsx';
import { useData } from '../context/DataContext.tsx';
import { useUser } from '../hooks/useUser.ts';

// Feature flags for early launch - set to true when ready to show these sections
const SHOW_COMMUNITY_SECTION = false;
const SHOW_FEATURED_SECTION = false;

interface HomePageProps {
  onSearch: (searchParams: { query: string; province: string; }) => void;
  isSearching: boolean;
  selectedProvince: string;
  onProvinceChange: (province: string) => void;
  onOpenLocationModal: () => void;
  navigate: NavigateFunction;
}

const sectionVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.5,
      ease: "easeOut" as const
    }
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.5,
      ease: "easeOut" as const
    }
  },
};

interface ScrollableFeaturedGridProps {
  items: any[];
  renderCard: (item: any) => React.ReactNode;
  gridKey: string;
}

const ScrollableFeaturedGrid: React.FC<ScrollableFeaturedGridProps> = ({ items, renderCard, gridKey }) => {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const cardWidthPlusGap = 320 + 24; // 320px card width + 1.5rem (24px) gap

  useEffect(() => {
    const scrollContainer = scrollRef.current;
    if (!scrollContainer) return;

    const handleScroll = () => {
      const scrollLeft = scrollContainer.scrollLeft;
      const newIndex = Math.round(scrollLeft / cardWidthPlusGap);
      if (newIndex !== activeIndex) {
        setActiveIndex(newIndex);
      }
    };

    scrollContainer.addEventListener('scroll', handleScroll, { passive: true });
    return () => scrollContainer.removeEventListener('scroll', handleScroll);
  }, [activeIndex, cardWidthPlusGap]);

  if (items.length === 0) return null;

  return (
    <>
      <motion.div ref={scrollRef} className="featured-grid" variants={{ visible: { transition: { staggerChildren: 0.1 } } }}>
        {items.map(item => (
          <motion.div key={item.id} variants={itemVariants}>
            {renderCard(item)}
          </motion.div>
        ))}
      </motion.div>
      <div className="scroll-dots">
        {items.map((_, index) => (
          <div key={`${gridKey}-dot-${index}`} className={`scroll-dot ${index === activeIndex ? 'active' : ''}`} />
        ))}
      </div>
    </>
  );
};


export const HomePage: React.FC<HomePageProps> = ({
  onSearch,
  isSearching,
  selectedProvince,
  onProvinceChange,
  onOpenLocationModal,
  navigate,
}) => {
  const { currentUser } = useAuth();
  const { allJobsForAdmin } = useJobs();
  const { allHelperProfilesForAdmin } = useHelpers();
  const { allWebboardPostsForAdmin, webboardComments } = useWebboard();
  const { allBlogPosts } = useBlog();
  const { users } = useUsers();
  const { userInterests, userSavedPosts } = useData();
  const userActions = useUser();
  const webboardActions = useWebboard();



  const getAuthorDisplayName = (userId: string, fallbackName?: string): string => {
    const author = users.find(u => u && u.id === userId);
    return author?.publicDisplayName || fallbackName || "ผู้ใช้ไม่ทราบชื่อ";
  };

  const totalJobs = allJobsForAdmin?.length || 0;
  const totalHelpers = allHelperProfilesForAdmin?.length || 0;
  const totalUsers = users?.length || 0;

  const popularCategories = useMemo(() => {
    if (!allJobsForAdmin) return [];
    const categoryCounts: Record<string, number> = {};
    allJobsForAdmin.forEach(job => {
      if (job.category) {
        categoryCounts[job.category] = (categoryCounts[job.category] || 0) + 1;
      }
    });
    return Object.entries(categoryCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([name]) => name as JobCategory);
  }, [allJobsForAdmin]);

  const featuredJobs = useMemo(() => allJobsForAdmin ? allJobsForAdmin.filter(j => j.isPinned).slice(0, 4) : [], [allJobsForAdmin]);
  const featuredHelpers = useMemo(() => allHelperProfilesForAdmin ? allHelperProfilesForAdmin.filter(p => p.isPinned).slice(0, 4) : [], [allHelperProfilesForAdmin]);
  const popularPosts: EnrichedWebboardPost[] = useMemo(() => {
    if (!allWebboardPostsForAdmin) return [];
    return [...allWebboardPostsForAdmin]
      .map(post => {
        const author = users.find(u => u.id === post.userId);
        return {
          ...post,
          commentCount: webboardComments.filter(c => c.postId === post.id).length,
          authorPhoto: author?.photo || post.authorPhoto,
          isAuthorAdmin: !!author && author.role === UserRole.Admin,
        };
      })
      .sort((a, b) => (b.likes.length + b.commentCount) - (a.likes.length + a.commentCount))
      .slice(0, 3);
  }, [allWebboardPostsForAdmin, webboardComments, users]);
  const latestArticles = useMemo(() => allBlogPosts ? [...allBlogPosts].filter(p => p.status === 'published').sort((a, b) => new Date(b.publishedAt as string).getTime() - new Date(a.publishedAt as string).getTime()).slice(0, 3) : [], [allBlogPosts]);


  return (
    <div className="w-full h-full flex flex-col overflow-x-hidden">
      <div className="relative w-full">
        <div className="container mx-auto flex justify-center px-4 sm:px-6 py-12 sm:py-20">
          <div className="flex flex-col items-center text-center max-w-2xl w-full">
            <div
              className="relative flex justify-center items-center gap-1 sm:gap-2"
            >
              <h1 className="hero-title">
                หาจ๊อบจ้า<span>.</span>
              </h1>
              <div className="w-12 h-12 sm:w-16 sm:h-16 flex-shrink-0">
                <iframe
                  src="https://lottie.host/embed/dea64b7c-31e7-4c7a-8b2d-c34914e1ed05/dozIYy35G2.lottie"
                  className="w-full h-full border-0 relative bottom-2 sm:bottom-3"
                  title="Animated blue cat logo"
                  style={{ pointerEvents: 'none' }}
                ></iframe>
              </div>
            </div>
            <p className="hero-subtitle">แพลตฟอร์มสำหรับธุรกิจและคนยุคโมเดิร์น</p>

            <UniversalSearchBar
              onSearch={onSearch}
              isLoading={isSearching}
              selectedProvince={selectedProvince}
              onProvinceChange={onProvinceChange}
              onOpenLocationModal={onOpenLocationModal}
            />

            <div className="hidden sm:flex items-center justify-center space-x-4 mt-4">
              <button onClick={() => navigate('/find-jobs')} className="secondary-browse-link">
                ดูประกาศงานทั้งหมด
              </button>
              <span className="text-neutral-gray">|</span>
              <button onClick={() => navigate('/find-helpers')} className="secondary-browse-link">
                ดูโปรไฟล์ทั้งหมด
              </button>
            </div>
          </div>
        </div>
      </div>

      {SHOW_COMMUNITY_SECTION && (
        <section className="community-section">
          <div className="container mx-auto">
            <div>
              <div className="text-center">
                <div className="relative inline-block">
                  <h2 className="section-title relative z-10 bg-transparent px-4" style={{ textShadow: '1px 1px 3px rgba(255,255,255,0.7)' }}>
                    ชุมชนของเรา
                  </h2>
                  <div
                    className="absolute -top-7 -right-6 w-20 h-20 pointer-events-none z-0"
                    style={{ transform: 'rotate(15deg)' }}
                  >
                    <iframe
                      src="https://lottie.host/embed/a33fa7da-f52a-401d-82f0-e1c291ba5cef/14PbBkD10U.lottie?background=transparent"
                      style={{ width: '100%', height: '100%', border: 'none' }}
                      title="Sparkle animation"
                    ></iframe>
                  </div>
                </div>
              </div>

              {/* Stats in a clean row */}
              <div className="flex flex-wrap justify-center gap-8 md:gap-16 mb-10">
                <div className="text-center">
                  <p className="community-stat-number">{totalJobs.toLocaleString()}</p>
                  <p className="community-stat-label">ประกาศงาน</p>
                </div>
                <div className="text-center">
                  <p className="community-stat-number">{totalHelpers.toLocaleString()}</p>
                  <p className="community-stat-label">โปรไฟล์ผู้ช่วย</p>
                </div>
                <div className="text-center">
                  <p className="community-stat-number">{totalUsers.toLocaleString()}</p>
                  <p className="community-stat-label">ผู้ใช้งาน</p>
                </div>
              </div>

              {/* Popular categories with smaller heading */}
              <div className="text-center">
                <p className="text-sm font-medium text-neutral-gray mb-3">หมวดหมู่ยอดนิยม</p>
                {/* Mobile view: Simple flex wrap */}
                <div className="flex md:hidden flex-wrap gap-2 justify-center">
                  {popularCategories.map(cat => (
                    <span key={cat} className="community-category-pill">{cat}</span>
                  ))}
                </div>
                {/* Desktop view: 3 on top, 2 on bottom, centered */}
                <div className="hidden md:flex flex-col items-center gap-2">
                  <div className="flex flex-wrap gap-2 justify-center">
                    {popularCategories.slice(0, 3).map(cat => (
                      <span key={cat} className="community-category-pill">{cat}</span>
                    ))}
                  </div>
                  <div className="flex flex-wrap gap-2 justify-center">
                    {popularCategories.slice(3, 5).map(cat => (
                      <span key={cat} className="community-category-pill">{cat}</span>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {SHOW_FEATURED_SECTION && (
        <section className="featured-listings-section">
          <div className="container mx-auto">
            <div className="text-center mb-8">
              <div className="relative inline-block">
                <h2 className="section-title relative z-10 bg-transparent px-4">
                  รายการแนะนำ
                </h2>
                <iframe
                  src="https://lottie.host/embed/35902302-a071-440b-8588-7af1fcf5158e/ftyrRvsEXf.lottie"
                  style={{
                    position: 'absolute',
                    width: '100%',
                    height: 'auto',
                    border: 'none',
                    bottom: '-25px',
                    left: '0',
                    zIndex: 0,
                    pointerEvents: 'none',
                    transform: 'scale(2.0, 0.7)',
                  }}
                  title="Doodle underline animation"
                ></iframe>
              </div>
            </div>

            {featuredJobs.length > 0 && (
              <>
                <h3 className="featured-subheader">📢 ประกาศงาน</h3>
                <ScrollableFeaturedGrid
                  items={featuredJobs}
                  gridKey="jobs"
                  renderCard={(item: Job) => (
                    <JobCard job={item} currentUser={currentUser} getAuthorDisplayName={getAuthorDisplayName} onToggleInterest={() => userActions.toggleInterest(item.id, 'job', item.userId)} isInterested={userInterests.some(i => i.targetId === item.id)} authorPhotoUrl={users.find(u => u.id === item.userId)?.photo} isAuthorVerified={users.find(u => u.id === item.userId)?.adminVerified} />
                  )}
                />
              </>
            )}

            {featuredHelpers.length > 0 && (
              <>
                <h3 className="featured-subheader">👥 โปรไฟล์/บริการ</h3>
                <ScrollableFeaturedGrid
                  items={featuredHelpers}
                  gridKey="helpers"
                  renderCard={(item: HelperProfile) => (
                    <HelperCard profile={item as any} currentUser={currentUser} getAuthorDisplayName={getAuthorDisplayName} onToggleInterest={() => userActions.toggleInterest(item.id, 'helperProfile', item.userId)} isInterested={userInterests.some(i => i.targetId === item.id)} isAuthorVerified={users.find(u => u.id === item.userId)?.adminVerified} />
                  )}
                />
              </>
            )}

            {false && popularPosts.length > 0 && (
              <>
                <h3 className="featured-subheader">💬 กระทู้ยอดนิยม</h3>
                <motion.div className="vertical-grid-mobile" variants={{ visible: { transition: { staggerChildren: 0.1 } } }}>
                  {popularPosts.map(item => <motion.div key={item.id} variants={itemVariants}><WebboardPostCard post={item} currentUser={currentUser} onViewPost={(id) => navigate(`/webboard/post/${id}`)} onToggleLike={() => webboardActions.toggleWebboardPostLike(item.id)} onToggleSave={() => userActions.saveWebboardPost(item.id)} isSaved={userSavedPosts.includes(item.id)} requestLoginForAction={() => navigate('/login')} getAuthorDisplayName={getAuthorDisplayName} onSharePost={() => { }} /></motion.div>)}
                </motion.div>
              </>
            )}

            {latestArticles.length > 0 && (
              <>
                <h3 className="featured-subheader">📖 บทความล่าสุด</h3>
                <motion.div className="vertical-grid-mobile" variants={{ visible: { transition: { staggerChildren: 0.1 } } }}>
                  {latestArticles.map(item => <motion.div key={item.id} variants={itemVariants} className="h-72"><BlogCard post={item as EnrichedBlogPost} onSelectPost={(slug) => navigate(`/blog/${slug}`)} /></motion.div>)}
                </motion.div>
              </>
            )}
          </div>
        </section>
      )}
    </div>
  );
};
