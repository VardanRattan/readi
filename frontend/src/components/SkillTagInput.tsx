"use client";

import React, { useState, useEffect, KeyboardEvent } from "react";
import { X } from "lucide-react";
import { api } from "@/lib/api";
import { TaxonomySkill } from "@/lib/types";

let taxonomyCachePromise: Promise<TaxonomySkill[]> | null = null;
function loadTaxonomyCached(): Promise<TaxonomySkill[]> {
  if (!taxonomyCachePromise) {
    taxonomyCachePromise = api.getTaxonomySkills().catch(() => []);
  }
  return taxonomyCachePromise;
}

interface SkillTagInputProps {
  skills: string[];
  onChange: (skills: string[]) => void;
  placeholder?: string;
  category?: "technical" | "soft";
}

export function SkillTagInput({
  skills,
  onChange,
  placeholder = "Type a skill and press Enter or comma...",
  category = "technical",
}: SkillTagInputProps) {
  const [inputVal, setInputVal] = useState("");
  const [taxonomy, setTaxonomy] = useState<TaxonomySkill[]>([]);
  const [isFocused, setIsFocused] = useState(false);
  const [activeSuggestionIndex, setActiveSuggestionIndex] = useState(-1);

  useEffect(() => {
    let active = true;
    loadTaxonomyCached().then((list) => {
      if (active) setTaxonomy(list);
    });
    return () => {
      active = false;
    };
  }, []);

  const addSkill = (raw: string) => {
    const trimmed = raw.trim();
    if (!trimmed) return;
    // Case-insensitive deduplication
    const exists = skills.some(
      (s) => s.toLowerCase() === trimmed.toLowerCase(),
    );
    if (!exists) {
      onChange([...skills, trimmed]);
    }
    setInputVal("");
    setActiveSuggestionIndex(-1);
  };

  const removeSkill = (indexToRemove: number) => {
    onChange(skills.filter((_, idx) => idx !== indexToRemove));
  };

  const existingLower = new Set(skills.map((s) => s.toLowerCase()));
  const query = inputVal.trim().toLowerCase();
  const suggestions =
    isFocused && query.length > 0
      ? taxonomy
          .filter(
            (t) =>
              t.category === category &&
              !existingLower.has(t.name.toLowerCase()) &&
              (t.name.toLowerCase().includes(query) ||
                t.aliases.some((a) => a.toLowerCase().includes(query))),
          )
          .slice(0, 6)
      : [];

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown" && suggestions.length > 0) {
      e.preventDefault();
      setActiveSuggestionIndex((prev) =>
        prev < suggestions.length - 1 ? prev + 1 : 0,
      );
    } else if (e.key === "ArrowUp" && suggestions.length > 0) {
      e.preventDefault();
      setActiveSuggestionIndex((prev) =>
        prev > 0 ? prev - 1 : suggestions.length - 1,
      );
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (
        activeSuggestionIndex >= 0 &&
        activeSuggestionIndex < suggestions.length
      ) {
        addSkill(suggestions[activeSuggestionIndex].name);
      } else if (suggestions.length > 0 && query.length > 0) {
        const exact = suggestions.find((s) => s.name.toLowerCase() === query);
        addSkill(exact ? exact.name : inputVal);
      } else {
        addSkill(inputVal);
      }
    } else if (e.key === ",") {
      e.preventDefault();
      addSkill(inputVal);
    } else if (e.key === "Backspace" && !inputVal && skills.length > 0) {
      removeSkill(skills.length - 1);
    } else if (e.key === "Escape") {
      setIsFocused(false);
      setActiveSuggestionIndex(-1);
    }
  };

  return (
    <div className="relative">
      <div className="skill-tag-input-box p-2 border border-[rgba(28,25,23,0.18)] rounded-xl bg-white focus-within:border-[#2f5d50] focus-within:ring-1 focus-within:ring-[#2f5d50] transition-all min-h-[44px] flex flex-wrap items-center gap-1.5">
        {skills.map((skill, idx) => (
          <span
            key={`${skill}-${idx}`}
            className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg text-xs font-semibold select-none ${
              category === "technical"
                ? "bg-[#eaf1ee] text-[#2f5d50] border border-[#2f5d50]/20"
                : "bg-[#f1ede4] text-[#57534e] border border-[rgba(28,25,23,0.1)]"
            }`}
          >
            {skill}
            <button
              type="button"
              onClick={() => removeSkill(idx)}
              className="hover:opacity-75 cursor-pointer ml-0.5 p-0.5 rounded"
              aria-label={`Remove ${skill}`}
            >
              <X className="w-3 h-3" />
            </button>
          </span>
        ))}
        <input
          type="text"
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={Boolean(isFocused && suggestions.length > 0)}
          aria-controls="skill-suggestions-listbox"
          aria-haspopup="listbox"
          value={inputVal}
          onChange={(e) => {
            setInputVal(e.target.value);
            setActiveSuggestionIndex(-1);
          }}
          onFocus={() => setIsFocused(true)}
          onKeyDown={handleKeyDown}
          onBlur={() => {
            setTimeout(() => {
              setIsFocused(false);
              setActiveSuggestionIndex(-1);
            }, 150);
          }}
          placeholder={skills.length === 0 ? placeholder : ""}
          className="flex-1 min-w-[120px] border-none outline-none text-xs sm:text-sm text-[#1c1917] placeholder-[#78716c] px-1 py-0.5 bg-transparent"
        />
      </div>

      {suggestions.length > 0 && isFocused && (
        <ul
          id="skill-suggestions-listbox"
          role="listbox"
          aria-label="Skill suggestions"
          className="absolute left-0 right-0 mt-1 bg-white border border-[rgba(28,25,23,0.14)] rounded-xl shadow-lg py-1 z-30 max-h-48 overflow-y-auto"
        >
          {suggestions.map((s, idx) => (
            <li
              key={s.id}
              role="option"
              aria-selected={idx === activeSuggestionIndex}
            >
              <button
                type="button"
                onMouseDown={(e) => {
                  e.preventDefault();
                  addSkill(s.name);
                }}
                className={`w-full text-left px-3 py-1.5 text-xs text-[#1c1917] flex items-center justify-between cursor-pointer ${
                  idx === activeSuggestionIndex
                    ? "bg-[#eaf1ee] text-[#2f5d50] font-bold"
                    : "hover:bg-[#f8f6f1]"
                }`}
              >
                <span className="font-medium">{s.name}</span>
                {s.aliases.length > 0 && (
                  <span className="text-[11px] text-[#78716c] truncate ml-2">
                    {s.aliases.slice(0, 2).join(", ")}
                  </span>
                )}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
