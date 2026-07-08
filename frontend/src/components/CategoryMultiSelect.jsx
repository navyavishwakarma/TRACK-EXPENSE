import React, { useMemo, useState } from 'react';
import { Plus, X } from 'lucide-react';

const DEFAULT_CATEGORIES = [
  'Food',
  'Transport',
  'Shopping',
  'Entertainment',
  'Utilities',
  'Healthcare',
  'Education',
  'Housing',
  'Travel',
  'Bills',
  'Groceries',
  'Other',
];

const normalizeCategoryValue = (value) => {
  const trimmed = value.trim();
  const customMatch = trimmed.match(/^Add\s+"?(.+?)"?$/i);
  return customMatch ? customMatch[1].trim() : trimmed;
};

const CategoryMultiSelect = ({ value = [], onChange, isDark = false, placeholder = 'Type or select categories' }) => {
  const [inputValue, setInputValue] = useState('');
  const [isFocused, setIsFocused] = useState(false);

  const selectedCategories = Array.isArray(value) ? value : [];

  const suggestions = useMemo(() => {
    const normalizedInput = inputValue.trim().toLowerCase();
    const baseSuggestions = DEFAULT_CATEGORIES.filter((item) => {
      const alreadySelected = selectedCategories.some((selected) => selected.toLowerCase() === item.toLowerCase());
      return !alreadySelected && (!normalizedInput || item.toLowerCase().includes(normalizedInput));
    });

    const customSuggestion = normalizedInput && !DEFAULT_CATEGORIES.some((item) => item.toLowerCase() === normalizedInput) && !selectedCategories.some((selected) => selected.toLowerCase() === normalizedInput)
      ? [`Add "${inputValue.trim()}"`]
      : [];

    return [...baseSuggestions, ...customSuggestion];
  }, [inputValue, selectedCategories]);

  const addCategory = (rawValue) => {
    const category = normalizeCategoryValue(rawValue);
    if (!category) return;

    const exists = selectedCategories.some((selected) => selected.toLowerCase() === category.toLowerCase());
    if (!exists) {
      onChange?.([...selectedCategories, category]);
    }

    setInputValue('');
  };

  const removeCategory = (categoryToRemove) => {
    onChange?.(selectedCategories.filter((item) => item !== categoryToRemove));
  };

  const handleKeyDown = (event) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      addCategory(inputValue);
    } else if (event.key === 'Backspace' && !inputValue && selectedCategories.length > 0) {
      event.preventDefault();
      removeCategory(selectedCategories[selectedCategories.length - 1]);
    }
  };

  return (
    <div className="w-full">
      <div className={`rounded-2xl border px-3 py-2 shadow-sm transition ${isDark ? 'border-slate-700 bg-slate-950' : 'border-gray-300 bg-white'}`}>
        <div className="flex flex-wrap gap-2">
          {selectedCategories.map((category) => (
            <button
              key={category}
              type="button"
              onClick={() => removeCategory(category)}
              className={`flex items-center gap-1 rounded-full px-2.5 py-1 text-sm font-medium transition ${isDark ? 'bg-slate-800 text-slate-100 hover:bg-slate-700' : 'bg-teal-50 text-teal-700 hover:bg-teal-100'}`}
            >
              <span>{category}</span>
              <X size={14} />
            </button>
          ))}

          <input
            value={inputValue}
            onChange={(event) => setInputValue(event.target.value)}
            onKeyDown={handleKeyDown}
            onFocus={() => setIsFocused(true)}
            onBlur={() => setTimeout(() => setIsFocused(false), 120)}
            placeholder={selectedCategories.length > 0 ? '' : placeholder}
            className={`min-w-[140px] flex-1 border-none bg-transparent py-1 text-sm outline-none ${isDark ? 'text-slate-100 placeholder:text-slate-500' : 'text-slate-900 placeholder:text-slate-400'}`}
          />
        </div>
      </div>

      {isFocused && suggestions.length > 0 && (
        <div className={`mt-2 rounded-2xl border p-2 shadow-sm ${isDark ? 'border-slate-700 bg-slate-900' : 'border-gray-200 bg-gray-50'}`}>
          {suggestions.map((suggestion) => (
            <button
              key={suggestion}
              type="button"
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => addCategory(suggestion)}
              className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-sm transition ${isDark ? 'text-slate-200 hover:bg-slate-800' : 'text-slate-700 hover:bg-white'}`}
            >
              <span>{suggestion}</span>
              <Plus size={14} className="text-teal-500" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

export default CategoryMultiSelect;
