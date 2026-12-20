import { Landmark, Palette, Home, UtensilsCrossed, Compass, Award } from 'lucide-react';
import { getCulturalProfile } from '../data/culturalAtlas';

/**
 * Art-gallery cultural band balancing the bottom of every view with real
 * Indian heritage data, custom mural & Warli artwork, and quick navigation.
 */
export default function CulturalShowcase({
  city,
  foodGuide,
  onOpenFood,
  onOpenRoute,
  onOpenTrending,
}) {
  const profile = getCulturalProfile(city.id, city.name, city.state);
  const topDish = foodGuide?.dishes?.[0]?.name || 'Traditional Regional Thali';

  const pillars = [
    {
      icon: Landmark,
      badge: 'Architecture',
      title: profile.architecture,
      desc: profile.unescoNote,
      accent: 'text-[#B44C2B] bg-[#FCECE6] border-[#E7BFA9]',
      actionLabel: 'Explore Route',
      onClick: onOpenRoute,
    },
    {
      icon: Palette,
      badge: 'Living Folk Art',
      title: profile.artForm,
      desc: profile.artNote,
      accent: 'text-[#1A233A] bg-[#E9EDF5] border-[#C1CADE]',
      actionLabel: 'See Crowd Pulse',
      onClick: onOpenTrending,
    },
    {
      icon: Home,
      badge: 'Sacred Hospitality',
      title: 'Dharmashalas & Rest Shelters',
      desc: profile.hospitalityNote,
      accent: 'text-[#1B6B5A] bg-[#E5F4F0] border-[#B2DDD2]',
      actionLabel: 'Find Rest Stops',
      onClick: onOpenRoute,
    },
    {
      icon: UtensilsCrossed,
      badge: 'Culinary Heritage',
      title: topDish,
      desc: foodGuide?.takeawaySpecialty || profile.craft,
      accent: 'text-[#8F5B12] bg-[#FCF2DC] border-[#E5C98E]',
      actionLabel: 'Taste Specialties',
      onClick: onOpenFood,
    },
  ];

  return (
    <section className="mt-10 space-y-6">
      {/* Ornate section crest */}
      <div className="heritage-divider text-[#9A7120]">
        <span className="font-heritage text-sm sm:text-base font-bold tracking-wide text-[#5C3D1E] px-2">
          Living Culture & Art Atlas · {city.name}
        </span>
      </div>

      {/* Paired Artwork Gallery Row (inspired by royal murals & Warli folk geometry) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Panoramic Indian Heritage Mural Card — framed artwork with zero overlay obstruction */}
        <article className="lg:col-span-7 rounded-2xl overflow-hidden border-2 border-[#C89B3C]/75 shadow-lg bg-[#1A233A] flex flex-col">
          <div className="relative aspect-[16/9] max-h-[260px] w-full overflow-hidden border-b border-[#C89B3C]/60">
            <img
              src="/assets/culture-mural-banner.jpg"
              alt={`Heritage mural celebrating Indian architecture and ${city.name}`}
              className="w-full h-full object-cover"
              loading="lazy"
            />
          </div>
          <div className="p-4 sm:p-5 text-[#FFF8EA] space-y-1.5 flex-1">
            <div className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.16em] bg-[#C89B3C]/20 border border-[#E8C273]/55 text-[#F6E2B3] px-2.5 py-0.5 rounded-full">
              <Award className="w-3 h-3" />
              {city.state} Heritage Chronicle
            </div>
            <h3 className="font-heritage text-lg sm:text-xl font-bold leading-snug text-[#FFFBF2]">
              {profile.architecture}
            </h3>
            <p className="text-xs sm:text-sm text-[#EADDC2] leading-relaxed">
              {profile.unescoNote} Festival highlight:{' '}
              <span className="font-bold text-[#F6DF9F]">{profile.festival}</span>.
            </p>
          </div>
        </article>

        {/* Paired Classical Mural & Warli Folk Art Card */}
        <article className="lg:col-span-5 rounded-2xl overflow-hidden border-2 border-[#C89B3C]/75 shadow-lg bg-[#3B2317] flex flex-col">
          <div className="relative aspect-[16/9] max-h-[260px] w-full overflow-hidden border-b border-[#C89B3C]/60">
            <img
              src="/assets/folk-art-panel.jpg"
              alt="Classical Indian mural paired with Maharashtra Warli folk art"
              className="w-full h-full object-cover"
              loading="lazy"
            />
          </div>
          <div className="p-4 sm:p-5 text-[#FFF8EA] space-y-1.5 flex-1">
            <div className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.16em] bg-[#F4DFAD]/15 border border-[#F4DFAD]/50 text-[#F9E8C4] px-2.5 py-0.5 rounded-full">
              <Palette className="w-3 h-3" />
              {profile.artOrigin}
            </div>
            <h3 className="font-heritage text-lg font-bold leading-snug text-[#FFFBF2]">
              {profile.artForm}
            </h3>
            <p className="text-xs text-[#EEDEC2] leading-relaxed">
              {profile.artNote} <span className="font-bold text-[#F4DFAD]">Craft: {profile.craft}.</span>
            </p>
          </div>
        </article>
      </div>

      {/* 4 Balanced Cultural Pillar Cards (zero dead empty space, airy breathing room) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-stretch">
        {pillars.map((p) => {
          const Icon = p.icon;
          return (
            <div
              key={p.badge}
              className="heritage-card rounded-2xl p-5 flex flex-col justify-between gap-3"
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`inline-flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-[0.12em] border px-2.5 py-1 rounded-full ${p.accent}`}
                  >
                    <Icon className="w-3 h-3" />
                    {p.badge}
                  </span>
                </div>
                <h4 className="font-heritage text-base font-bold text-[#241C16] leading-snug">
                  {p.title}
                </h4>
                <p className="text-xs text-[#5E4E40] leading-relaxed">{p.desc}</p>
              </div>
              {p.onClick && (
                <button
                  type="button"
                  onClick={p.onClick}
                  className="inline-flex items-center gap-1.5 text-[11px] font-extrabold text-[#B44C2B] hover:text-[#7A2D18] pt-2 border-t border-[#EEE3D0] self-start"
                >
                  <Compass className="w-3.5 h-3.5" />
                  {p.actionLabel} →
                </button>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
