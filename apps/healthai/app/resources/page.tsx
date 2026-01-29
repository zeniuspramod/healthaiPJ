"use client";

import { useState, useMemo } from "react";
import {
  Navigation,
  Footer,
  Resource,
  ResourceProps,
} from "@/components/marketing";
import {
  Search,
  Filter,
  BookOpen,
  FileText,
  Award,
  BookMarked,
} from "lucide-react";
import { Button } from "@healthai/ui";

/* eslint-disable no-restricted-syntax */
// External CDN URLs (Unsplash) are allowed for demo content

// Sample resources data
const sampleResources: ResourceProps[] = [
  {
    id: "1",
    type: "blog",
    title: "The Future of AI in Healthcare: Trends for 2024",
    description:
      "Explore how artificial intelligence is transforming healthcare delivery, from diagnostic support to personalized treatment plans.",
    author: "Dr. Sarah Johnson",
    publishedDate: "Jan 15, 2024",
    readTime: "8 min read",
    category: "AI in Healthcare",
    thumbnail:
      "https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?w=800&h=600&fit=crop",
    requiresEmail: false,
  },
  {
    id: "2",
    type: "whitepaper",
    title: "Complete Guide to HIPAA Compliance for Healthcare Organizations",
    description:
      "A comprehensive whitepaper covering HIPAA requirements, implementation strategies, and best practices for maintaining compliance.",
    author: "Michael Chen",
    publishedDate: "Jan 10, 2024",
    readTime: "25 min read",
    category: "Compliance",
    thumbnail:
      "https://images.unsplash.com/photo-1450101499163-c8848c66ca85?w=800&h=600&fit=crop",
    downloadUrl: "/downloads/hipaa-compliance-guide.pdf",
    requiresEmail: true,
  },
  {
    id: "3",
    type: "case_study",
    title: "How City Hospital Reduced No-Shows by 50% with AI",
    description:
      "Learn how City Hospital implemented AI-powered appointment management and achieved remarkable results in patient engagement.",
    author: "Emily Thompson",
    publishedDate: "Jan 5, 2024",
    readTime: "12 min read",
    category: "Case Studies",
    thumbnail:
      "https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?w=800&h=600&fit=crop",
    downloadUrl: "/downloads/city-hospital-case-study.pdf",
    requiresEmail: true,
  },
  {
    id: "4",
    type: "guide",
    title: "Implementing Telehealth: A Step-by-Step Guide",
    description:
      "Practical guide for healthcare organizations looking to implement or expand their telehealth capabilities.",
    author: "Dr. Priya Patel",
    publishedDate: "Dec 28, 2023",
    readTime: "15 min read",
    category: "Telehealth",
    thumbnail:
      "https://images.unsplash.com/photo-1588776814546-1ffcf47267a5?w=800&h=600&fit=crop",
    downloadUrl: "/downloads/telehealth-implementation-guide.pdf",
    requiresEmail: true,
  },
  {
    id: "5",
    type: "blog",
    title: "EHR Integration Best Practices for Multi-Specialty Clinics",
    description:
      "Key considerations and strategies for successfully integrating EHR systems across multiple specialties and departments.",
    author: "James Rodriguez",
    publishedDate: "Dec 20, 2023",
    readTime: "10 min read",
    category: "EHR/EMR",
    thumbnail:
      "https://images.unsplash.com/photo-1576091160550-2173dba999ef?w=800&h=600&fit=crop",
    requiresEmail: false,
  },
  {
    id: "6",
    type: "whitepaper",
    title: "ROI of Healthcare Automation: Data-Driven Analysis",
    description:
      "Detailed analysis of return on investment for healthcare automation, including real-world data and financial projections.",
    author: "David Kim",
    publishedDate: "Dec 15, 2023",
    readTime: "20 min read",
    category: "Healthcare Technology",
    thumbnail:
      "https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=800&h=600&fit=crop",
    downloadUrl: "/downloads/healthcare-automation-roi.pdf",
    requiresEmail: true,
  },
  {
    id: "7",
    type: "case_study",
    title: "Diagnostic Center Streamlines Operations with LIMS Integration",
    description:
      "How a leading diagnostic center improved efficiency and reduced errors through comprehensive LIMS integration.",
    author: "Dr. Sarah Johnson",
    publishedDate: "Dec 10, 2023",
    readTime: "14 min read",
    category: "Case Studies",
    thumbnail:
      "https://images.unsplash.com/photo-1532187863486-abf9dbad1b69?w=800&h=600&fit=crop",
    downloadUrl: "/downloads/lims-integration-case-study.pdf",
    requiresEmail: true,
  },
  {
    id: "8",
    type: "blog",
    title: "Patient Engagement Strategies for Modern Healthcare",
    description:
      "Proven strategies to improve patient engagement using multi-channel communication and personalized outreach.",
    author: "Emily Thompson",
    publishedDate: "Dec 5, 2023",
    readTime: "9 min read",
    category: "Patient Engagement",
    thumbnail:
      "https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?w=800&h=600&fit=crop",
    requiresEmail: false,
  },
  {
    id: "9",
    type: "guide",
    title: "Healthcare Analytics: Measuring What Matters",
    description:
      "Comprehensive guide to implementing healthcare analytics and tracking key performance indicators.",
    author: "Michael Chen",
    publishedDate: "Nov 28, 2023",
    readTime: "18 min read",
    category: "Analytics",
    thumbnail:
      "https://images.unsplash.com/photo-1460925895917-afdab827c52f?w=800&h=600&fit=crop",
    downloadUrl: "/downloads/healthcare-analytics-guide.pdf",
    requiresEmail: true,
  },
  {
    id: "10",
    type: "blog",
    title: "Voice AI in Healthcare: Beyond Appointment Scheduling",
    description:
      "Exploring innovative applications of voice AI technology in healthcare beyond traditional appointment booking.",
    author: "Dr. Priya Patel",
    publishedDate: "Nov 20, 2023",
    readTime: "11 min read",
    category: "AI in Healthcare",
    thumbnail:
      "https://images.unsplash.com/photo-1531746790731-6c087fecd65a?w=800&h=600&fit=crop",
    requiresEmail: false,
  },
];

const categories = [
  "All",
  "AI in Healthcare",
  "Compliance",
  "Case Studies",
  "Telehealth",
  "EHR/EMR",
  "Healthcare Technology",
  "Patient Engagement",
  "Analytics",
];

const types: Array<"all" | ResourceProps["type"]> = [
  "all",
  "blog",
  "whitepaper",
  "case_study",
  "guide",
];

const typeIcons = {
  all: Filter,
  blog: BookOpen,
  whitepaper: FileText,
  case_study: Award,
  guide: BookMarked,
};

const typeLabels = {
  all: "All Types",
  blog: "Blog Posts",
  whitepaper: "Whitepapers",
  case_study: "Case Studies",
  guide: "Guides",
};

export default function ResourcesPage() {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [selectedType, setSelectedType] = useState<
    "all" | ResourceProps["type"]
  >("all");

  // Filter resources based on search query, category, and type
  const filteredResources = useMemo(() => {
    return sampleResources.filter((resource) => {
      const matchesSearch =
        searchQuery === "" ||
        resource.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        resource.description
          .toLowerCase()
          .includes(searchQuery.toLowerCase()) ||
        resource.author.toLowerCase().includes(searchQuery.toLowerCase());

      const matchesCategory =
        selectedCategory === "All" || resource.category === selectedCategory;

      const matchesType =
        selectedType === "all" || resource.type === selectedType;

      return matchesSearch && matchesCategory && matchesType;
    });
  }, [searchQuery, selectedCategory, selectedType]);

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#1E3A5F] via-[#2A4A6F] to-[#1E3A5F]">
      {/* Navigation */}
      <Navigation sticky={true} transparent={false} />

      {/* Header */}
      <div className="container mx-auto px-4 py-20">
        <div className="text-center mb-12">
          <h1 className="text-5xl font-bold text-white mb-4">
            Resources & Insights
          </h1>
          <p className="text-xl text-white/70 max-w-3xl mx-auto">
            Explore our collection of blog posts, whitepapers, case studies, and
            guides on healthcare technology and best practices.
          </p>
        </div>

        {/* Search Bar */}
        <div className="max-w-2xl mx-auto mb-12">
          <div className="relative">
            <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-white/50 w-5 h-5" />
            <input
              type="text"
              placeholder="Search resources..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-white/10 backdrop-blur-sm border border-white/20 rounded-xl pl-12 pr-4 py-4 text-white placeholder-white/50 focus:outline-none focus:ring-2 focus:ring-[#FF6B35] focus:border-transparent"
            />
          </div>
        </div>

        {/* Filters */}
        <div className="max-w-6xl mx-auto mb-12">
          {/* Type Filter */}
          <div className="mb-6">
            <h3 className="text-white font-semibold mb-3">Filter by Type</h3>
            <div className="flex flex-wrap gap-3">
              {types.map((type) => {
                const Icon = typeIcons[type];
                return (
                  <button
                    key={type}
                    onClick={() => setSelectedType(type)}
                    className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-all ${
                      selectedType === type
                        ? "bg-[#FF6B35] text-white"
                        : "bg-white/10 text-white/70 hover:bg-white/20"
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    {typeLabels[type]}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Category Filter */}
          <div>
            <h3 className="text-white font-semibold mb-3">
              Filter by Category
            </h3>
            <div className="flex flex-wrap gap-3">
              {categories.map((category) => (
                <button
                  key={category}
                  onClick={() => setSelectedCategory(category)}
                  className={`px-4 py-2 rounded-lg font-medium transition-all ${
                    selectedCategory === category
                      ? "bg-[#4ECDC4] text-white"
                      : "bg-white/10 text-white/70 hover:bg-white/20"
                  }`}
                >
                  {category}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Results Count */}
        <div className="max-w-6xl mx-auto mb-6">
          <p className="text-white/70">
            Showing {filteredResources.length}{" "}
            {filteredResources.length === 1 ? "resource" : "resources"}
          </p>
        </div>

        {/* Resources Grid */}
        <div className="max-w-6xl mx-auto">
          {filteredResources.length > 0 ? (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
              {filteredResources.map((resource) => (
                <Resource key={resource.id} {...resource} />
              ))}
            </div>
          ) : (
            <div className="text-center py-20">
              <div className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-2xl p-12 max-w-md mx-auto">
                <Search className="w-16 h-16 text-white/30 mx-auto mb-4" />
                <h3 className="text-2xl font-bold text-white mb-2">
                  No resources found
                </h3>
                <p className="text-white/70 mb-6">
                  Try adjusting your search or filters to find what you're
                  looking for.
                </p>
                <Button
                  onClick={() => {
                    setSearchQuery("");
                    setSelectedCategory("All");
                    setSelectedType("all");
                  }}
                  className="bg-[#FF6B35] hover:bg-[#E55A2B] text-white font-semibold"
                >
                  Clear Filters
                </Button>
              </div>
            </div>
          )}
        </div>

        {/* Newsletter CTA */}
        <div className="max-w-4xl mx-auto mt-20">
          <div className="bg-gradient-to-r from-[#FF6B35] to-[#4ECDC4] rounded-2xl p-12 text-center">
            <h2 className="text-3xl font-bold text-white mb-4">Stay Updated</h2>
            <p className="text-white/90 text-lg mb-8">
              Subscribe to our newsletter to receive the latest resources,
              insights, and updates directly in your inbox.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center max-w-md mx-auto">
              <input
                type="email"
                placeholder="Enter your email"
                className="flex-1 px-4 py-3 rounded-lg bg-white/20 backdrop-blur-sm border border-white/30 text-white placeholder-white/60 focus:outline-none focus:ring-2 focus:ring-white"
              />
              <Button className="bg-white text-[#1E3A5F] px-8 py-3 rounded-lg font-semibold hover:bg-white/90 transition-colors">
                Subscribe
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Footer */}
      <Footer />
    </div>
  );
}
