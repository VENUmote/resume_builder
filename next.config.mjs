/** @type {import('next').NextConfig} */
const nextConfig = {
  serverExternalPackages: ["pdfjs-dist", "tesseract.js", "tesseract.js-core", "@napi-rs/canvas"],
  outputFileTracingIncludes: {
    "/api/resume/parse": ["./node_modules/pdfjs-dist/legacy/build/pdf.worker.mjs"],
    "/api/jd/parse": ["./node_modules/pdfjs-dist/legacy/build/pdf.worker.mjs"]
  }
};

export default nextConfig;
