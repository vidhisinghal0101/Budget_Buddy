const CATEGORY_META = {
  Food: { icon: '🍽️', color: '#10b981' },
  Transport: { icon: '🚗', color: '#3b82f6' },
  Bills: { icon: '⚡', color: '#ef4444' },
  Shopping: { icon: '🛍️', color: '#f59e0b' },
  Entertainment: { icon: '🎬', color: '#8b5cf6' },
  Healthcare: { icon: '💊', color: '#ec4899' },
  Salary: { icon: '💼', color: '#10b981' },
  Freelance: { icon: '💻', color: '#6366f1' },
  Gym: { icon: '🏋️', color: '#14b8a6' },
  Subscriptions: { icon: '🔁', color: '#8b5cf6' },
  Other: { icon: '🏷️', color: '#6b7280' }
};

export function getCategoryMeta(name, customCategories = []) {
  const custom = customCategories.find(
    (c) => c.name?.toLowerCase() === String(name || '').toLowerCase()
  );
  const preset = CATEGORY_META[name] || CATEGORY_META.Other;
  return {
    icon: preset.icon,
    color: custom?.color || preset.color
  };
}

export default function CategoryBadge({ category, customCategories = [] }) {
  const meta = getCategoryMeta(category, customCategories);

  return (
    <span className="inline-flex items-center gap-2 px-2.5 py-1 rounded-xl border border-main/60 bg-bg-main/60 text-sm font-medium text-main">
      <span
        className="w-2.5 h-2.5 rounded-full shrink-0"
        style={{ backgroundColor: meta.color }}
      />
      <span aria-hidden="true">{meta.icon}</span>
      <span>{category}</span>
    </span>
  );
}
