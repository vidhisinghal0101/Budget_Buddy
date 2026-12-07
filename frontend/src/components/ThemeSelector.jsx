import { useTheme } from '../context/ThemeContext';
import ThemeToggle from './ThemeToggle';

export default function ThemeSelector() {
  const { colorTheme, changeColorTheme, currency, changeCurrency, CURRENCIES } = useTheme();

  const colors = [
    { name: 'emerald', class: 'bg-emerald-500' },
    { name: 'blue', class: 'bg-blue-500' },
    { name: 'indigo', class: 'bg-indigo-500' },
    { name: 'purple', class: 'bg-purple-500' },
    { name: 'rose', class: 'bg-rose-500' },
    { name: 'amber', class: 'bg-amber-500' },
  ];

  return (
    <div className="flex items-center space-x-5 flex-wrap gap-y-2 justify-center">
      {/* Currency Selector */}
      <div className="relative">
        <select
          value={currency.code}
          onChange={(e) => changeCurrency(e.target.value)}
          className="appearance-none bg-surface border border-main text-main text-base font-semibold rounded-xl px-4 py-2 pr-9 shadow-sm focus:outline-none focus:ring-2 focus:ring-primary cursor-pointer"
          title="Select Currency"
        >
          {CURRENCIES.map((c) => (
            <option key={c.code} value={c.code}>
              {c.symbol} {c.code}
            </option>
          ))}
        </select>
        <div className="pointer-events-none absolute inset-y-0 right-3 flex items-center">
          <svg className="w-4 h-4 text-muted" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        </div>
      </div>

      {/* Color Palette */}
      <div className="flex items-center space-x-2.5 bg-surface px-3 py-2 rounded-full shadow-sm border border-main">
        {colors.map((color) => (
          <button
            key={color.name}
            onClick={() => changeColorTheme(color.name)}
            className={`w-6 h-6 rounded-full ${color.class} transition-transform hover:scale-125 ${
              colorTheme === color.name ? 'ring-2 ring-offset-2 ring-gray-400 scale-110' : ''
            }`}
            title={`Set ${color.name} theme`}
          />
        ))}
      </div>
      <ThemeToggle className="p-2.5" />
    </div>
  );
}
