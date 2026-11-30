import type { CSSProperties } from "react";

const pageStyle: CSSProperties = {
  minHeight: "100vh",
  background: "linear-gradient(180deg, #fdfaf4 0%, #eef2e6 100%)",
  padding: "24px 20px 100px",
  fontFamily: "Georgia, 'Times New Roman', serif",
};

const headingStyle: CSSProperties = {
  fontSize: "28px",
  color: "#4a5a43",
  marginBottom: "6px",
  fontWeight: "normal",
};

const subheadingStyle: CSSProperties = {
  fontSize: "15px",
  color: "#7a8a71",
  marginBottom: "28px",
  fontFamily: "Arial, sans-serif",
};

const sectionTitleStyle: CSSProperties = {
  fontSize: "20px",
  color: "#4a5a43",
  marginBottom: "14px",
  fontWeight: "normal",
};

const cardStyle: CSSProperties = {
  background: "#fdfbf6",
  borderRadius: "18px",
  overflow: "hidden",
  marginBottom: "20px",
  boxShadow: "0 2px 10px rgba(74, 90, 67, 0.1)",
};

const imageStyle: CSSProperties = {
  width: "100%",
  height: "200px",
  objectFit: "cover",
  display: "block",
};

const cardBodyStyle: CSSProperties = {
  padding: "14px 16px",
  borderLeft: "4px solid #9caf88",
};

const cardTitleStyle: CSSProperties = {
  fontSize: "17px",
  color: "#4a5a43",
  marginBottom: "4px",
  fontFamily: "Arial, sans-serif",
  fontWeight: 600,
};

const cardTextStyle: CSSProperties = {
  fontSize: "14px",
  color: "#7a8a71",
  fontFamily: "Arial, sans-serif",
  lineHeight: 1.4,
};


const articles = [
  
  {
    image: "https://images.pexels.com/photos/4046950/pexels-photo-4046950.jpeg",
    title: "Injection Tips",
    text: "Simple guidance to make injections feel a little easier.",
},
{
  title: "Coping with the Two-Week Wait",
  text: "...",
  image: "https://images.pexels.com/photos/14426300/pexels-photo-14426300.jpeg",
},
  {
    image: "https://images.pexels.com/photos/6764091/pexels-photo-6764091.jpeg",
    title: "Talking to Family & Friends",
    text: "How to share (or not share) your journey, on your terms.",
  },
  {
    image: "https://images.pexels.com/photos/8442534/pexels-photo-8442534.jpeg",
    title: "Questions to Ask Your Clinic",
    text: "A helpful list to bring to your next appointment.",
  },
];

export default function CommunityPage() {
  return (
    <div style={pageStyle}>
      <h1 style={headingStyle}>Community</h1>
      <p style={subheadingStyle}>A quiet space with support, guidance, and comfort for your journey.</p>

      <h2 style={sectionTitleStyle}>Support Articles</h2>

      {articles.map((article) => (
        <div style={cardStyle} key={article.title}>
          <img src={article.image} alt={article.title} style={imageStyle} />
          <div style={cardBodyStyle}>
            <div style={cardTitleStyle}>{article.title}</div>
            <div style={cardTextStyle}>{article.text}</div>
          </div>
        </div>
      ))}
    </div>
  );
}
