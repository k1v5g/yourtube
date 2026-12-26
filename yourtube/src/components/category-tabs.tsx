"use client";

import { useState } from "react";

const categories = ["All", "Music", "Gaming", "Movies", "News", "Sports", "Technology", "Comedy", "Education", "Science", "Travel", "Food", "Fashion"];

export default function CategoryTabs() {
  const [activeCategory, setActiveCategory] = useState("All");

  return (
    <div className="no-scrollbar -mx-4 mb-6 flex gap-2 overflow-x-auto px-4 md:-mx-6 md:px-6">
      {categories.map((category) => (
        <button
          key={category}
          onClick={() => setActiveCategory(category)}
          className={`tap h-9 shrink-0 whitespace-nowrap rounded-full border px-4 text-sm transition-colors ${
            activeCategory === category
              ? "border-foreground bg-foreground text-background"
              : "bg-secondary text-foreground hover:bg-accent"
          }`}
        >
          {category}
        </button>
      ))}
    </div>
  );
}
