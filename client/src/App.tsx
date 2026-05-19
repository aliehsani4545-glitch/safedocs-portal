import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import HomePage from './pages/HomePage';
import MergePage from './pages/MergePage';
import EditPage from './pages/EditPage';
import WordToPdfPage from './pages/WordToPdfPage';
import PdfToWordPage from './pages/PdfToWordPage';
import ImageToPdfPage from './pages/ImageToPdfPage';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/merge" element={<MergePage />} />
        <Route path="/edit" element={<EditPage />} />
        <Route path="/word-to-pdf" element={<WordToPdfPage />} />
        <Route path="/pdf-to-word" element={<PdfToWordPage />} />
        <Route path="/image-to-pdf" element={<ImageToPdfPage />} />
      </Routes>
    </BrowserRouter>
  );
}
