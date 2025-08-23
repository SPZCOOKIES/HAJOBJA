
import React, { useState, useEffect } from 'react';
import type { User, HelperProfile, VouchInfo, Job, Vouch } from '../types/types.ts'; 
import { HelperEducationLevelOption, GenderOption, VouchType } from '../types/types.ts'; 
import { Button } from './Button.tsx';
import { useNavigate, useLocation } from 'react-router-dom';
import { useUsers } from '../hooks/useUsers.ts';
import { useHelpers } from '../hooks/useHelpers.ts';
import { useAuth } from '../context/AuthContext.tsx';
import { useUser } from '../hooks/useUser.ts';
import { useJobs } from '../hooks/useJobs.ts';
import { VouchModal } from './VouchModal.tsx';
import { VouchesListModal } from './VouchesListModal.tsx';
import { ReportVouchModal } from './ReportVouchModal.tsx';
import { AudioPlayer } from './AudioPlayer.tsx';


interface PublicProfilePageProps {
  onBack: () => void; 
  userId: string;
  helperProfileId?: string;
  jobId?: string;
}

const FallbackAvatarPublic: React.FC<{ name?: string, size?: string }> = ({ name, size = "w-40 h-40" }) => {
  const initial = name ? name.charAt(0).toUpperCase() : '👤';
  return (
    <div className={`${size} rounded-full bg-neutral flex items-center justify-center text-6xl font-sans text-white shadow-lg mx-auto`}>
      {initial}
    </div>
  );
};

const calculateAgePublic = (birthdateString?: string): number | null => {
  if (!birthdateString) return null;
  const birthDate = new Date(birthdateString);
  if (isNaN(birthDate.getTime())) return null;
  const today = new Date();
  if (birthDate > today) return null;
  let age = today.getFullYear() - birthDate.getFullYear();
  const monthDiff = today.getMonth() - birthDate.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
    age--;
  }
  return age;
};

const TrustBadgesPublicProfile: React.FC<{ user: User, helperProfile?: HelperProfile }> = ({ user, helperProfile }) => {
  const badges = [];
  if (user.adminVerified) {
    badges.push(
      <span key="verified" className="bg-green-100 text-green-700 text-sm px-2.5 py-1 rounded-full font-medium">✅ ยืนยันตัวตน</span>
    );
  }
  if (user.profileComplete) {
    badges.push(
      <span key="complete" className="bg-blue-100 text-blue-700 text-sm px-2.5 py-1 rounded-full font-medium">โปรไฟล์ครบถ้วน</span>
    );
  }
  if (helperProfile?.isSuspicious) { 
    badges.push(
      <span key="suspicious" className="bg-red-100 text-red-700 text-sm px-2.5 py-1 rounded-full font-medium">🔺 ระวังผู้ใช้นี้</span>
    );
  }
  
  if (badges.length === 0) return null;
  
  return (
    <div className="flex gap-2 flex-wrap my-3 justify-center font-sans">
      {badges}
    </div>
  );
};

const VouchDisplay: React.FC<{ vouchInfo?: VouchInfo, onShowVouches: () => void }> = ({ vouchInfo, onShowVouches }) => {
  if (!vouchInfo || vouchInfo.total === 0) {
    return (
      <div className="text-center text-sm font-serif text-neutral-medium p-3 bg-neutral-light/40 rounded-lg">
        ยังไม่มีใครรับรองผู้ใช้นี้
      </div>
    );
  }

  const vouchItems = [
    { type: VouchType.WorkedTogether, label: '🤝 ร่วมงานด้วย', count: vouchInfo.worked_together || 0 },
    { type: VouchType.Colleague, label: '🏢 เพื่อนร่วมงาน', count: vouchInfo.colleague || 0 },
    { type: VouchType.Community, label: '🏘️ คนในพื้นที่', count: vouchInfo.community || 0 },
    { type: VouchType.Personal, label: '😊 คนรู้จัก', count: vouchInfo.personal || 0 },
  ].filter(item => item.count > 0);

  return (
    <div className="space-y-2">
      <div className="grid grid-cols-2 gap-x-4 gap-y-2">
        {vouchItems.map(item => (
          <div key={item.type} className="flex items-center text-sm">
            <span className="font-sans font-medium text-neutral-dark">{item.label}:</span>
            <span className="ml-2 font-sans font-semibold text-secondary-hover">{item.count} คน</span>
          </div>
        ))}
      </div>
      <div className="text-center pt-2">
        <button onClick={onShowVouches} className="text-xs font-sans text-neutral-medium hover:text-secondary hover:underline">
          ดูรายละเอียดการรับรองทั้งหมด ({vouchInfo.total})
        </button>
      </div>
    </div>
  );
};


export const PublicProfilePage: React.FC<PublicProfilePageProps> = ({ onBack, userId, helperProfileId, jobId }) => {
  const { currentUser } = useAuth();
  const { users } = useUsers();
  const { allHelperProfilesForAdmin } = useHelpers();
  const { allJobsForAdmin } = useJobs();
  const navigate = useNavigate();
  const location = useLocation();
  const { vouchForUser } = useUser();

  const [vouchListModalUser, setVouchListModalUser] = useState<User | null>(null);
  const [vouchModalUser, setVouchModalUser] = useState<User | null>(null);
  const [reportVouchModalData, setReportVouchModalData] = useState<{ vouchToReport: Vouch; mode: 'report' | 'withdraw' } | null>(null);
  
  const user = users.find(u => u.id === userId);
  const helperProfile = helperProfileId ? allHelperProfilesForAdmin.find(p => p.id === helperProfileId) : undefined;
  const jobDetails = jobId ? allJobsForAdmin.find(j => j.id === jobId) : undefined;
  
  if (!user) {
    return <div>User not found.</div>;
  }
  
  const age = calculateAgePublic(user.birthdate);

  const renderInfoItem = (label: string, value?: string | number | null, highlight: boolean = false, isMultiline: boolean = false, fullWidth: boolean = false, isLink: boolean = false) => {
    if ((value === undefined || value === null || (typeof value === 'string' && !value.trim())) && value !== 0) return null;
    let valueClass = 'text-neutral-medium';
    if (highlight) valueClass = 'text-lg text-secondary-hover font-semibold';
    return (
      <div className={`mb-3 ${fullWidth ? 'md:col-span-2' : ''}`}>
        <span className="font-sans font-medium text-neutral-dark">{label}: </span>
        {isMultiline ? (<div className={`font-serif whitespace-pre-wrap ${valueClass} mt-1`}>{value}</div>)
        : isLink && typeof value === 'string' ? (<a href={value.startsWith('http') ? value : `https://${value}`} target="_blank" rel="noopener noreferrer" className={`font-serif ${valueClass} hover:underline text-blue-600`}>{value}</a>)
        : (<span className={`font-serif ${valueClass}`}>{value}</span>)}
      </div>
    );
  };
  
  const personalityItems = [ { label: "🎧 เพลงที่ชอบ", value: user.favoriteMusic }, { label: "📚 หนังสือที่ชอบ", value: user.favoriteBook }, { label: "🎬 หนังที่ชอบ", value: user.favoriteMovie }, { label: "🧶 งานอดิเรก", value: user.hobbies, isMultiline: true }, { label: "🍜 อาหารที่ชอบ", value: user.favoriteFood }, { label: "🚫 สิ่งที่ไม่ชอบที่สุด", value: user.dislikedThing }, ].filter(item => item.value && item.value.trim() !== '');
  const hasBusinessInfo = user.isBusinessProfile && (user.businessName || user.businessType || user.aboutBusiness || user.businessAddress || user.businessWebsite || user.businessSocialProfileLink);
  const headerBaseStyle = "text-xl font-sans font-semibold text-primary-dark mb-3";


  return (
    <>
    <div className="container mx-auto p-4 sm:p-8 max-w-2xl my-8">
      <div className="bg-white shadow-xl rounded-xl p-6 md:p-10 border border-neutral-DEFAULT">
        <div className="text-center mb-6">
          {user.photo ? (<img src={user.photo} alt={user.publicDisplayName} className="w-40 h-40 rounded-full object-cover shadow-lg mx-auto mb-4" loading="lazy" decoding="async" />) : (<FallbackAvatarPublic name={user.publicDisplayName} />)}
          <h2 className="text-3xl font-sans font-bold text-secondary-hover mt-4">{user.publicDisplayName}</h2>
          <TrustBadgesPublicProfile user={user} helperProfile={helperProfile} />
        </div>
        
        {user.voiceIntroUrl && (
             <div className="mb-6 pt-4 border-t border-neutral-DEFAULT/30">
                <h3 className={headerBaseStyle}>🎶 เสียงแนะนำตัว</h3>
                <AudioPlayer audioUrl={user.voiceIntroUrl} />
            </div>
        )}
        
        <div className="mb-6 pt-4 border-t border-neutral-DEFAULT/30">
            <h3 className={headerBaseStyle}>รับรองจากชุมชน</h3>
            <VouchDisplay vouchInfo={user.vouchInfo} onShowVouches={() => setVouchListModalUser(user)} />
            {currentUser && currentUser.id !== user.id && (
                <div className="text-center mt-4">
                    <Button onClick={() => setVouchModalUser(user)} variant="outline" colorScheme="primary" size="sm">👍 รับรองคุณ {user.publicDisplayName}</Button>
                </div>
            )}
        </div>

        {!user.isBusinessProfile && (
            <div className="mb-6 pt-4 border-t border-neutral-DEFAULT/30">
                <h3 className={headerBaseStyle}>ข้อมูลส่วนตัว:</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-0">
                    {renderInfoItem("ชื่อเล่น", user.nickname)}
                    {renderInfoItem("ชื่อจริง", user.firstName)}
                    {renderInfoItem("นามสกุล", user.lastName)}
                    {renderInfoItem("อายุ", age ? `${age} ปี` : (user.birthdate ? 'ข้อมูลวันเกิดไม่ถูกต้อง' : null))}
                    {renderInfoItem("เพศ", user.gender !== GenderOption.NotSpecified ? user.gender : null)}
                    {renderInfoItem("ระดับการศึกษา", user.educationLevel !== HelperEducationLevelOption.NotStated ? user.educationLevel : null)}
                    {renderInfoItem("ที่อยู่", user.address, false, true, true)}
                </div>
            </div>
        )}
        
        {helperProfile && (
             <div className="mb-6 pt-4 border-t border-neutral-DEFAULT/30">
                <h3 className={headerBaseStyle}>เกี่ยวกับบริการ "{helperProfile.profileTitle}":</h3>
                 {helperProfile.serviceVoiceIntroUrl && (
                    <div className="mb-4">
                        <h4 className="text-md font-sans font-medium text-neutral-dark mb-2">🎙️ เสียงแนะนำสำหรับบริการนี้</h4>
                        <AudioPlayer audioUrl={helperProfile.serviceVoiceIntroUrl} />
                    </div>
                )}
                {helperProfile.details && helperProfile.details.trim() !== '' &&
                    <p className="font-serif text-neutral-medium whitespace-pre-wrap p-3 bg-neutral-light rounded-md">{helperProfile.details}</p>
                }
            </div>
        )}

        {jobDetails && (
             <div className="mb-6 pt-4 border-t border-neutral-DEFAULT/30">
                <h3 className={headerBaseStyle}>รายละเอียดงาน "{jobDetails.title}":</h3>
                {jobDetails.description && jobDetails.description.trim() !== '' &&
                    <p className="font-serif text-neutral-medium whitespace-pre-wrap p-3 bg-neutral-light rounded-md">{jobDetails.description}</p>
                }
            </div>
        )}

        {!user.isBusinessProfile && user.introSentence && user.introSentence.trim() !== '' && (
            <div className="mb-6 pt-4 border-t border-neutral-DEFAULT/30">
                <h3 className={headerBaseStyle}>💬 เกี่ยวกับฉัน</h3>
                <p className="font-serif text-neutral-medium whitespace-pre-wrap p-3 bg-neutral-light rounded-md">{user.introSentence}</p>
            </div>
        )}

        {hasBusinessInfo && (
            <div className="mb-6 pt-4 border-t border-neutral-DEFAULT/30">
                <h3 className={headerBaseStyle}>🏢 เกี่ยวกับธุรกิจ</h3>
                <div className="space-y-1 bg-neutral-light/30 p-4 rounded-lg border border-neutral-DEFAULT/50">
                    {renderInfoItem("ชื่อธุรกิจ/ร้านค้า", user.businessName)}
                    {renderInfoItem("ประเภทธุรกิจ", user.businessType)}
                    {renderInfoItem("เกี่ยวกับธุรกิจ", user.aboutBusiness, false, true)}
                    {renderInfoItem("ที่ตั้งธุรกิจ", user.businessAddress, false, true)}
                    {renderInfoItem("เว็บไซต์", user.businessWebsite, false, false, false, true)}
                    {renderInfoItem("โซเชียลโปรไฟล์ธุรกิจ", user.businessSocialProfileLink, false, false, false, true)}
                </div>
            </div>
        )}
        
        {!user.isBusinessProfile && personalityItems.length > 0 && (
            <div className="mb-6 pt-4 border-t border-neutral-DEFAULT/30">
                <h3 className={headerBaseStyle}>ข้อมูลเพิ่มเติม:</h3>
                <div className="space-y-1 bg-neutral-light/50 p-4 rounded-lg">
                    {personalityItems.map(item => renderInfoItem(item.label, item.value, false, true))}
                </div>
            </div>
        )}

        {currentUser ? (
          <>
            <div className="mb-6 pt-4 border-t border-neutral-DEFAULT/30">
              <h3 className={headerBaseStyle}>ข้อมูลติดต่อ</h3>
              <ul className="space-y-2 font-serif text-base text-neutral-dark">
                  {user.mobile && <li>📞 <span className="font-sans font-medium">เบอร์โทร:</span> {user.mobile}</li>}
                  {user.lineId && <li>💬 <span className="font-sans font-medium">LINE ID:</span> {user.lineId}</li>}
                  {user.facebook && <li>🌐 <span className="font-sans font-medium">Facebook:</span> <a href={user.facebook.startsWith('http') ? user.facebook : `https://${user.facebook}`} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">{user.facebook}</a></li>}
              </ul>
            </div>
            
            <div className="mt-8 p-4 bg-amber-50 border border-amber-200 rounded-lg">
                <h4 className="font-sans font-semibold text-amber-800 flex items-center gap-2 text-base mb-2">
                    <span role="img" aria-label="warning">⚠️</span>
                    ข้อควรระวังเพื่อความปลอดภัย
                </h4>
                <ul className="list-disc list-inside space-y-1 text-sm text-neutral-dark font-serif pl-2">
                    <li><span className="font-sans font-semibold">ห้ามโอนเงินล่วงหน้า</span> หรือก่อนเจอหน้ากัน</li>
                    <li><span className="font-sans font-semibold">นัดพบในที่สาธารณะ</span> และปลอดภัยเสมอ</li>
                    <li><span className="font-sans font-semibold">ตรวจสอบข้อมูลให้รอบคอบ</span> ก่อนตกลงจ้างงาน</li>
                </ul>
                <button
                    onClick={() => navigate('/safety')}
                    className="text-xs font-sans text-neutral-medium hover:text-secondary hover:underline mt-3 block w-full text-right"
                  >
                    อ่านคำแนะนำฉบับเต็มเพื่อความปลอดภัยของคุณ →
                  </button>
            </div>
          </>
        ) : (
          <div className="mt-6 pt-4 border-t border-neutral-DEFAULT/30 text-center">
            <Button onClick={() => navigate('/login', { state: { from: location.pathname } })} variant="primary" size="lg">
              เข้าสู่ระบบเพื่อดูข้อมูลติดต่อ
            </Button>
          </div>
        )}
        
        <div className="mt-8 text-center"><Button onClick={onBack} variant="outline" colorScheme="secondary" size="md">กลับไปหน้ารายการ</Button></div>
      </div>
    </div>
    {vouchModalUser && currentUser && <VouchModal isOpen={!!vouchModalUser} onClose={() => setVouchModalUser(null)} userToVouch={vouchModalUser} currentUser={currentUser} />}
    {vouchListModalUser && <VouchesListModal isOpen={!!vouchListModalUser} onClose={() => setVouchListModalUser(null)} userToList={vouchListModalUser} navigateToPublicProfile={(uid) => navigate(`/profile/${uid}`)} onReportVouch={(vouch, mode) => { setVouchListModalUser(null); setReportVouchModalData({ vouchToReport: vouch, mode }); }} currentUser={currentUser} />}
    {reportVouchModalData && <ReportVouchModal isOpen={!!reportVouchModalData} onClose={() => setReportVouchModalData(null)} vouchToReport={reportVouchModalData.vouchToReport} mode={reportVouchModalData.mode} />}
    </>
  );
};
