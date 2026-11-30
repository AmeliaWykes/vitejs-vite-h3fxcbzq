import React from "react";
import { communityArticles } from "../data/communityArticles";

interface CommunityPageProps {
  onNavigate: (page: string) => void;
}

export default function CommunityPage({ onNavigate }: CommunityPageProps) {
  return (
    <div
      style={{
        minHeight: "100vh",
        background: "linear-gradient(180deg, #fdfaf4 0%, #eef2e6 100%)",
        padding: "24px 20px 100px",
        fontFamily: "Georgia, 'Times New Roman', serif",
      }}
    >
      <h1 style={{ fontSize: "1.6rem", margin: "0 0 6px", color: "#3f3a30" }}>
        Community
      </h1>
      <p
        style={{ fontSize: "0.95rem", color: "#6b6354", margin: "0 0 24px", lineHeight: 1.5 }}
      >
        A quiet space with support, guidance, and comfort for your journey.
      </p>

      <h2 style={{ fontSize: "1.1rem", color: "#5c6e4c", margin: "0 0 16px" }}>
        Support Articles
      </h2>

      {communityArticles.map((article) => (
        <div
          key={article.id}
          onClick={() => onNavigate(article.id)}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") onNavigate(article.id);
          }}
          style={{
            background: "#fdfbf6",
            borderRadius: "18px",
            marginBottom: "20px",
            boxShadow: "0 2px 10px rgba(74, 90, 67, 0.1)",
            overflow: "hidden",
            cursor: "pointer",
          }}
        >
          <img
            src={article.image}
            alt={article.title}
            style={{ width: "100%", height: "200px", objectFit: "cover" }}
          />
          <div style={{ padding: "14px 16px", borderLeft: "4px solid #9caf88" }}>
            <h3 style={{ fontSize: "1rem", margin: "0 0 6px", color: "#3f3a30" }}>
              {article.title}
            </h3>
            <p style={{ fontSize: "0.9rem", color: "#6b6354", margin: 0, lineHeight: 1.5 }}>
              {article.subtitle}
            </p>
          </div>
        </div>
      ))}
    </div>
  );
}