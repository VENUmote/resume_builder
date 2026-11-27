/** @type {import('next').NextConfig} */
const nextConfig = {
  serverExternalPackages: ["pdfjs-dist", "tesseract.js", "tesseract.js-core", "@napi-rs/canvas"]
};

export default nextConfig;
