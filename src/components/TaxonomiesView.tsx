import React, { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { api } from '../api/client';
import type {
  BlueprintField,
  BlueprintFieldType,
  CategoryItem,
  CmsStateBundle,
  TagItem,
} from '../types/cms';
import { slugify } from '../utils/blueprints';

interface TaxonomiesViewProps {
  state: CmsStateBundle;
  onStateChange: (next: CmsStateBundle) => void;
}

export const TaxonomiesView: React.FC<TaxonomiesViewProps> = ({ state, onStateChange }) => {
  const [tab, setTab] = useState<'categories' | 'tags' | 'blueprints'>('categories');

  // New category state
  const [catName, setCatName] = useState('');
  const [catDesc, setCatDesc] = useState('');

  // New tag state
  const [tagName, setTagName] = useState('');
  const [tagDesc, setTagDesc] = useState('');
  const [tagHidden, setTagHidden] = useState(false);

  // Blueprint field editor state
  const [selectedBpId, setSelectedBpId] = useState(state.blueprints[0]?.id || '');
  const [fieldLabel, setFieldLabel] = useState('');
  const [fieldType, setFieldType] = useState<BlueprintFieldType>('text');
  const [fieldCondField, setFieldCondField] = useState('');
  const [fieldCondValue, setFieldCondValue] = useState('');

  const activeBp = state.blueprints.find((b) => b.id === selectedBpId) || state.blueprints[0];

  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!catName.trim()) return;
    const item: CategoryItem = {
      id: `cat-${Date.now()}`,
      name: catName.trim(),
      slug: slugify(catName),
      description: catDesc.trim(),
      parentId: null,
      seoTitle: `${catName.trim()} — ${state.siteSettings.siteName}`,
      seoDescription: catDesc.trim(),
    };
    const res = await api.saveCollection('categories', [...state.categories, item]);
    onStateChange(res.state);
    setCatName('');
    setCatDesc('');
  };

  const handleAddTag = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tagName.trim()) return;
    const item: TagItem = {
      id: `tag-${Date.now()}`,
      name: tagName.trim(),
      slug: slugify(tagName),
      description: tagDesc.trim(),
      heroImage: '',
      hidden: tagHidden,
      seoTitle: `${tagName.trim()} — ${state.siteSettings.siteName}`,
      seoDescription: tagDesc.trim(),
    };
    const res = await api.saveCollection('tags', [...state.tags, item]);
    onStateChange(res.state);
    setTagName('');
    setTagDesc('');
    setTagHidden(false);
  };

  const handleAddBlueprintField = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeBp || !fieldLabel.trim()) return;
    const newField: BlueprintField = {
      id: `fld-${Date.now()}`,
      handle: slugify(fieldLabel).replace(/-/g, '_'),
      label: fieldLabel.trim(),
      type: fieldType,
      instructions: fieldType === 'array' ? 'Structured key-value array field' : '',
      options: fieldType === 'select' ? ['option_a', 'option_b'] : undefined,
      condition: fieldCondField
        ? { field: fieldCondField, operator: 'equals', value: fieldCondValue }
        : undefined,
    };
    const updatedBps = state.blueprints.map((bp) =>
      bp.id === activeBp.id ? { ...bp, fields: [...bp.fields, newField] } : bp
    );
    const res = await api.saveCollection('blueprints', updatedBps);
    onStateChange(res.state);
    setFieldLabel('');
    setFieldCondField('');
    setFieldCondValue('');
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
          Taxonomies &amp; Blueprints
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Categories, Publii-style Tags, and Statamic Blueprints with Array fields &amp; Conditional Logic
        </p>
      </div>

      <div className="inline-flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
        {[
          { id: 'categories', label: `Categories (${state.categories.length})` },
          { id: 'tags', label: `Tags (${state.tags.length})` },
          { id: 'blueprints', label: `Blueprints (${state.blueprints.length})` },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id as typeof tab)}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 cursor-pointer ${
              tab === t.id
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'categories' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <form
            onSubmit={handleAddCategory}
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3 h-fit"
          >
            <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
              Add Category
            </h2>
            <input
              type="text"
              value={catName}
              onChange={(e) => setCatName(e.target.value)}
              placeholder="Category name"
              className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
              required
            />
            <textarea
              rows={2}
              value={catDesc}
              onChange={(e) => setCatDesc(e.target.value)}
              placeholder="Description & SEO summary"
              className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Create Category
            </button>
          </form>

          <div className="lg:col-span-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl divide-y divide-slate-100 dark:divide-slate-800">
            {state.categories.map((cat) => (
              <div key={cat.id} className="px-5 py-4 flex items-center justify-between gap-4">
                <div>
                  <div className="text-sm font-semibold text-slate-900 dark:text-white">{cat.name}</div>
                  <div className="text-xs text-slate-500 mt-0.5">
                    <span className="font-mono">/categories/{cat.slug}</span> · {cat.description || 'No description'}
                  </div>
                </div>
                <button
                  type="button"
                  aria-label={`Delete category ${cat.name}`}
                  onClick={async () => {
                    const res = await api.saveCollection(
                      'categories',
                      state.categories.filter((c) => c.id !== cat.id)
                    );
                    onStateChange(res.state);
                  }}
                  className="p-1.5 text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 rounded cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'tags' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <form
            onSubmit={handleAddTag}
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3 h-fit"
          >
            <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
              Add Tag (Publii Taxonomy)
            </h2>
            <input
              type="text"
              value={tagName}
              onChange={(e) => setTagName(e.target.value)}
              placeholder="Tag name"
              className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
              required
            />
            <textarea
              rows={2}
              value={tagDesc}
              onChange={(e) => setTagDesc(e.target.value)}
              placeholder="Tag archive description"
              className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
            <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={tagHidden}
                onChange={(e) => setTagHidden(e.target.checked)}
              />
              <span>Hide tag from public archive lists</span>
            </label>
            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Create Tag
            </button>
          </form>

          <div className="lg:col-span-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl divide-y divide-slate-100 dark:divide-slate-800">
            {state.tags.map((tag) => (
              <div key={tag.id} className="px-5 py-4 flex items-center justify-between gap-4">
                <div>
                  <div className="text-sm font-semibold text-slate-900 dark:text-white">
                    #{tag.name} {tag.hidden ? '(Hidden)' : ''}
                  </div>
                  <div className="text-xs text-slate-500 mt-0.5">
                    <span className="font-mono">/tags/{tag.slug}</span> · {tag.description || 'Archive tag'}
                  </div>
                </div>
                <button
                  type="button"
                  aria-label={`Delete tag ${tag.name}`}
                  onClick={async () => {
                    const res = await api.saveCollection(
                      'tags',
                      state.tags.filter((t) => t.id !== tag.id)
                    );
                    onStateChange(res.state);
                  }}
                  className="p-1.5 text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 rounded cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'blueprints' && activeBp && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <form
            onSubmit={handleAddBlueprintField}
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3 h-fit"
          >
            <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
              Add Field to Blueprint
            </h2>
            <select
              value={activeBp.id}
              onChange={(e) => setSelectedBpId(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
            >
              {state.blueprints.map((bp) => (
                <option key={bp.id} value={bp.id}>
                  {bp.name} ({bp.appliesTo})
                </option>
              ))}
            </select>
            <input
              type="text"
              value={fieldLabel}
              onChange={(e) => setFieldLabel(e.target.value)}
              placeholder="Field label (e.g. Technical Specs)"
              className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
              required
            />
            <select
              value={fieldType}
              onChange={(e) => setFieldType(e.target.value as BlueprintFieldType)}
              className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
            >
              <option value="text">Text</option>
              <option value="textarea">Textarea</option>
              <option value="number">Number</option>
              <option value="select">Select Dropdown</option>
              <option value="toggle">Toggle Boolean</option>
              <option value="array">Array (Key-Value List)</option>
              <option value="date">Date</option>
            </select>

            <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-2">
              <div className="text-xs font-medium text-slate-600 dark:text-slate-400">
                Optional Conditional Logic
              </div>
              <select
                value={fieldCondField}
                onChange={(e) => setFieldCondField(e.target.value)}
                className="w-full px-2.5 py-1.5 text-xs rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
              >
                <option value="">Always visible</option>
                {activeBp.fields.map((f) => (
                  <option key={f.id} value={f.handle}>
                    Show when {f.handle} equals...
                  </option>
                ))}
              </select>
              {fieldCondField && (
                <input
                  type="text"
                  value={fieldCondValue}
                  onChange={(e) => setFieldCondValue(e.target.value)}
                  placeholder="Expected value (e.g. case_study)"
                  className="w-full px-2.5 py-1.5 text-xs rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              )}
            </div>

            <button
              type="submit"
              className="w-full py-2 px-3 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium cursor-pointer"
            >
              Add Blueprint Field
            </button>
          </form>

          <div className="lg:col-span-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl divide-y divide-slate-100 dark:divide-slate-800">
            <div className="px-5 py-3.5 text-xs font-medium text-slate-500 flex items-center justify-between">
              <span>{activeBp.name} Schema</span>
              <span className="font-mono">{activeBp.handle}</span>
            </div>
            {activeBp.fields.map((f) => (
              <div key={f.id} className="px-5 py-3.5 flex items-center justify-between gap-4">
                <div>
                  <div className="text-sm font-medium text-slate-900 dark:text-white">
                    {f.label} <span className="font-mono text-xs text-slate-400">({f.handle})</span>
                  </div>
                  <div className="text-xs text-slate-500 mt-0.5">
                    Type: {f.type}
                    {f.condition
                      ? ` · Conditional: if ${f.condition.field} ${f.condition.operator} "${f.condition.value}"`
                      : ' · Always visible'}
                  </div>
                </div>
                <button
                  type="button"
                  aria-label={`Remove field ${f.label}`}
                  onClick={async () => {
                    const updatedBps = state.blueprints.map((bp) =>
                      bp.id === activeBp.id
                        ? { ...bp, fields: bp.fields.filter((x) => x.id !== f.id) }
                        : bp
                    );
                    const res = await api.saveCollection('blueprints', updatedBps);
                    onStateChange(res.state);
                  }}
                  className="p-1.5 text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 rounded cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
