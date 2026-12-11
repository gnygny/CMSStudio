import React, { useMemo, useState } from 'react';
import { Smile, X } from 'lucide-react';

const EMOJI_GROUPS: Record<string, Array<{ char: string; name: string }>> = {
  Editorial: [
    { char: '✍️', name: 'writing hand' }, { char: '📝', name: 'memo' }, { char: '📖', name: 'open book' },
    { char: '📚', name: 'books' }, { char: '🗞️', name: 'newspaper' }, { char: '🖋️', name: 'fountain pen' },
    { char: '📌', name: 'pushpin' }, { char: '📎', name: 'paperclip' }, { char: '🔖', name: 'bookmark' },
    { char: '🗂️', name: 'dividers' }, { char: '🗃️', name: 'archive box' }, { char: '🧾', name: 'receipt' },
    { char: '📊', name: 'bar chart' }, { char: '📈', name: 'chart up' }, { char: '🔍', name: 'search' },
    { char: '💡', name: 'lightbulb' }, { char: '✨', name: 'sparkles' }, { char: '🎯', name: 'target' },
  ],
  Architecture: [
    { char: '🏛️', name: 'classical building' }, { char: '🏗️', name: 'construction' }, { char: '🏡', name: 'house garden' },
    { char: '🏢', name: 'office' }, { char: '🌉', name: 'bridge' }, { char: '🗼', name: 'tower' },
    { char: '🪨', name: 'rock stone' }, { char: '🪵', name: 'wood timber' }, { char: '🧱', name: 'brick' },
    { char: '📐', name: 'triangle ruler' }, { char: '📏', name: 'ruler' }, { char: '🧭', name: 'compass' },
    { char: '🗺️', name: 'world map' }, { char: '📍', name: 'location pin' }, { char: '🌲', name: 'evergreen tree' },
    { char: '⛰️', name: 'mountain' }, { char: '🌊', name: 'wave' }, { char: '🌅', name: 'sunrise' },
  ],
  Security: [
    { char: '🔐', name: 'locked key' }, { char: '🔒', name: 'lock' }, { char: '🔓', name: 'unlock' },
    { char: '🛡️', name: 'shield' }, { char: '🔑', name: 'key' }, { char: '🗝️', name: 'old key' },
    { char: '⚛️', name: 'atom quantum' }, { char: '🧬', name: 'dna' }, { char: '⚡', name: 'fast lightning' },
    { char: '🚀', name: 'rocket deploy' }, { char: '📦', name: 'package zip' }, { char: '💾', name: 'disk save' },
    { char: '🖥️', name: 'desktop' }, { char: '📱', name: 'mobile' }, { char: '🌐', name: 'globe web' },
    { char: '⚙️', name: 'gear settings' }, { char: '🔧', name: 'wrench' }, { char: '🧪', name: 'test tube' },
  ],
  Media: [
    { char: '📷', name: 'camera' }, { char: '📸', name: 'camera flash' }, { char: '🎥', name: 'movie camera' },
    { char: '🎬', name: 'clapper' }, { char: '🎞️', name: 'film frames' }, { char: '🖼️', name: 'framed picture' },
    { char: '🎨', name: 'palette' }, { char: '🎧', name: 'headphones' }, { char: '🎙️', name: 'studio mic' },
    { char: '🎵', name: 'musical note' }, { char: '🔊', name: 'speaker' }, { char: '▶️', name: 'play' },
    { char: '⏸️', name: 'pause' }, { char: '🔁', name: 'repeat' }, { char: '📡', name: 'rss broadcast' },
    { char: '📰', name: 'feed' }, { char: '🏷️', name: 'tag label' }, { char: '💬', name: 'speech' },
  ],
  Commerce: [
    { char: '🛒', name: 'cart' }, { char: '🛍️', name: 'shopping bags' }, { char: '💳', name: 'credit card' },
    { char: '💶', name: 'euro' }, { char: '💵', name: 'dollar' }, { char: '💷', name: 'pound' },
    { char: '🎟️', name: 'coupon ticket' }, { char: '🎁', name: 'gift' }, { char: '📬', name: 'mailbox' },
    { char: '🚚', name: 'delivery' }, { char: '⭐', name: 'star' }, { char: '🏆', name: 'trophy' },
    { char: '💎', name: 'gem' }, { char: '🔥', name: 'fire' }, { char: '✅', name: 'check' },
    { char: '⚠️', name: 'warning' }, { char: '❌', name: 'cross' }, { char: 'ℹ️', name: 'info' },
  ],
  Faces: [
    { char: '😀', name: 'grin' }, { char: '😊', name: 'smile' }, { char: '😉', name: 'wink' },
    { char: '😎', name: 'cool' }, { char: '🤩', name: 'star eyes' }, { char: '🤔', name: 'thinking' },
    { char: '🙌', name: 'celebrate' }, { char: '👏', name: 'clap' }, { char: '👍', name: 'thumbs up' },
    { char: '👌', name: 'ok' }, { char: '🤝', name: 'handshake' }, { char: '🙏', name: 'thanks' },
    { char: '💪', name: 'strong' }, { char: '👀', name: 'eyes' }, { char: '🧠', name: 'brain' },
    { char: '❤️', name: 'heart' }, { char: '🤍', name: 'white heart' }, { char: '🎉', name: 'party' },
  ],
  Nature: [
    { char: '🌿', name: 'herb' }, { char: '🍃', name: 'leaf' }, { char: '🌱', name: 'seedling' },
    { char: '🌳', name: 'tree' }, { char: '🌻', name: 'sunflower' }, { char: '🌹', name: 'rose' },
    { char: '☀️', name: 'sun' }, { char: '🌙', name: 'moon' }, { char: '⭐', name: 'star' },
    { char: '☁️', name: 'cloud' }, { char: '🌧️', name: 'rain' }, { char: '❄️', name: 'snow' },
    { char: '☕', name: 'coffee' }, { char: '🍵', name: 'tea' }, { char: '🥐', name: 'croissant' },
    { char: '🍷', name: 'wine' }, { char: '🕯️', name: 'candle' }, { char: '🕰️', name: 'clock' },
  ],
  Arrows: [
    { char: '→', name: 'right arrow' }, { char: '←', name: 'left arrow' }, { char: '↑', name: 'up arrow' },
    { char: '↓', name: 'down arrow' }, { char: '↗️', name: 'up right' }, { char: '↪️', name: 'return' },
    { char: '•', name: 'bullet' }, { char: '·', name: 'middle dot' }, { char: '—', name: 'em dash' },
    { char: '§', name: 'section' }, { char: '©', name: 'copyright' }, { char: '®', name: 'registered' },
    { char: '™', name: 'trademark' }, { char: '№', name: 'numero' }, { char: '∞', name: 'infinity' },
    { char: '⌘', name: 'command' }, { char: '⌥', name: 'option' }, { char: '⇧', name: 'shift' },
  ],
};

interface EmojiPickerProps {
  onSelect: (emoji: string) => void;
}

export const EmojiPickerButton: React.FC<EmojiPickerProps> = ({ onSelect }) => {
  const [open, setOpen] = useState(false);
  const [category, setCategory] = useState<string>('Editorial');
  const [search, setSearch] = useState('');

  const items = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return EMOJI_GROUPS[category] || [];
    return Object.values(EMOJI_GROUPS)
      .flat()
      .filter((e) => e.name.includes(q) || e.char === q);
  }, [category, search]);

  return (
    <div className="relative inline-block">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label="Insert emoji"
        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer"
      >
        <Smile className="w-3.5 h-3.5" />
        <span>Emoji</span>
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-80 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xl z-40 p-3">
          <div className="flex items-center justify-between gap-2 mb-2">
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search 144+ emojis & symbols..."
              className="w-full px-2.5 py-1.5 text-xs rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-1 focus:ring-blue-600"
            />
            <button
              type="button"
              aria-label="Close emoji picker"
              onClick={() => setOpen(false)}
              className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          {!search.trim() && (
            <div className="flex gap-1 overflow-x-auto pb-2 mb-2 border-b border-slate-100 dark:border-slate-800">
              {Object.keys(EMOJI_GROUPS).map((grp) => (
                <button
                  key={grp}
                  type="button"
                  onClick={() => setCategory(grp)}
                  className={`px-2 py-1 text-[11px] font-medium rounded whitespace-nowrap shrink-0 cursor-pointer ${
                    category === grp
                      ? 'bg-slate-900 text-white dark:bg-blue-600'
                      : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  {grp}
                </button>
              ))}
            </div>
          )}

          <div className="grid grid-cols-9 gap-1 max-h-48 overflow-y-auto">
            {items.map((item, idx) => (
              <button
                key={`${item.char}-${idx}`}
                type="button"
                title={item.name}
                onClick={() => {
                  onSelect(item.char);
                  setOpen(false);
                }}
                className="w-7 h-7 flex items-center justify-center rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-base cursor-pointer"
              >
                {item.char}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
