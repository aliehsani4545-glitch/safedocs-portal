import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import AppLayout from './components/Layout/AppLayout';
import Dashboard from './pages/Dashboard';
import MergePdf from './pages/MergePdf';
import SplitPdf from './pages/SplitPdf';
import CompressPdf from './pages/CompressPdf';
import RotatePdf from './pages/RotatePdf';
import DeletePages from './pages/DeletePages';
import ReorderPages from './pages/ReorderPages';
import WatermarkPdf from './pages/WatermarkPdf';
import PageNumbers from './pages/PageNumbers';
import ProtectPdf from './pages/ProtectPdf';
import UnlockPdf from './pages/UnlockPdf';
import RedactPdf from './pages/RedactPdf';
import SignPdf from './pages/SignPdf';
import ConvertPage from './pages/ConvertPage';
import AdminPanel from './pages/AdminPanel';
import Settings from './pages/Settings';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<AppLayout />}>
          <Route index element={<Dashboard />} />

          {/* PDF tools */}
          <Route path="pdf/merge"        element={<MergePdf />} />
          <Route path="pdf/split"        element={<SplitPdf />} />
          <Route path="pdf/compress"     element={<CompressPdf />} />
          <Route path="pdf/rotate"       element={<RotatePdf />} />
          <Route path="pdf/delete-pages" element={<DeletePages />} />
          <Route path="pdf/reorder-pages" element={<ReorderPages />} />
          <Route path="pdf/watermark"    element={<WatermarkPdf />} />
          <Route path="pdf/page-numbers" element={<PageNumbers />} />
          <Route path="pdf/protect"      element={<ProtectPdf />} />
          <Route path="pdf/unlock"       element={<UnlockPdf />} />
          <Route path="pdf/redact"       element={<RedactPdf />} />
          <Route path="pdf/sign"         element={<SignPdf />} />

          {/*
           * Convert tools — each has its own dedicated route.
           * /convert           → tab-based hub (ConvertPage renders tabs internally)
           * /convert/office    → Office → PDF (tab pre-selected)
           * /convert/image     → Bild  → PDF
           * /convert/pdf-to-images → PDF → Bilder
           */}
          <Route path="convert"              element={<ConvertPage />} />
          <Route path="convert/office"       element={<ConvertPage initialTab="office" />} />
          <Route path="convert/image"        element={<ConvertPage initialTab="image" />} />
          <Route path="convert/pdf-to-images" element={<ConvertPage initialTab="pdfToImages" />} />

          {/* System */}
          <Route path="admin"    element={<AdminPanel />} />
          <Route path="settings" element={<Settings />} />

          {/* Fallback */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
