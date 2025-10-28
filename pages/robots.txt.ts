import type { GetServerSideProps } from "next";

export default function RobotsTxt() {
  return null;
}

export const getServerSideProps: GetServerSideProps = async ({ res }) => {
  const base = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
  const robotsTxt = `User-agent: *
Allow: /
Sitemap: ${base.replace(/\/$/, "")}/sitemap.xml
`;

  res.setHeader("Content-Type", "text/plain; charset=utf-8");
  res.setHeader("Cache-Control", "public, max-age=300, s-maxage=600");
  res.write(robotsTxt);
  res.end();

  return {
    props: {},
  };
};


