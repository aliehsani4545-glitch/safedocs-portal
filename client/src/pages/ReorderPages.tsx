import { ArrowUpDown, GripVertical } from 'lucide-react';
import { useState } from 'react';
import {
  DndContext, closestCenter, KeyboardSensor, PointerSensor,
  useSensor, useSensors, DragEndEvent,
} from '@dnd-kit/core';
import {
  SortableContext, sortableKeyboardCoordinates, verticalListSortingStrategy,
  useSortable, arrayMove,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import PageHeader from '../components/ui/PageHeader';
import DropZone from '../components/ui/DropZone';
import ProcessButton from '../components/ui/ProcessButton';
import { useFileUpload } from '../hooks/useFileUpload';
import { useToolState } from '../hooks/useToolState';
import { api } from '../utils/api';
import { t } from '../utils/translations';

function SortableItem({ id, label }: { id: string; label: string }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id });
  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={`flex items-center gap-3 rounded-lg border px-3 py-2.5 bg-white dark:bg-slate-800 select-none ${
        isDragging ? 'border-brand-400 shadow-lg opacity-90' : 'border-slate-200 dark:border-slate-700'
      }`}
    >
      <span {...attributes} {...listeners} className="cursor-grab active:cursor-grabbing text-slate-300 hover:text-slate-500">
        <GripVertical size={16} />
      </span>
      <span className="text-sm text-slate-700 dark:text-slate-300">{label}</span>
    </div>
  );
}

export default function ReorderPages() {
  const { files, onDrop, removeFile, clearFiles } = useFileUpload();
  const tool = useToolState(t.tools.reorderPages.title);
  const [pageCount, setPageCount] = useState(5);
  const [items, setItems] = useState<string[]>([]);

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const onDrop_ = (fs: import('../store/useAppStore').UploadedFile[] extends never[] ? File[] : File[]) => {
    onDrop(fs);
    setItems(Array.from({ length: pageCount }, (_, i) => String(i + 1)));
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (over && active.id !== over.id) {
      setItems((prev) => {
        const oldIndex = prev.indexOf(String(active.id));
        const newIndex = prev.indexOf(String(over.id));
        return arrayMove(prev, oldIndex, newIndex);
      });
    }
  };

  const handleProcess = async () => {
    if (!files[0]) return;
    const order = items.map((n) => parseInt(n) - 1);
    await tool.run(() => api.pdf.reorderPages(files[0].file, order), 'safedocs-omsorterad.pdf');
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <PageHeader icon={ArrowUpDown} title={t.tools.reorderPages.title} description={t.tools.reorderPages.description} />
      {files.length === 0 ? (
        <>
          <div className="flex items-center gap-3">
            <label className="label mb-0">Sidantal i dokumentet</label>
            <input type="number" min={2} max={500} value={pageCount} onChange={(e) => setPageCount(Math.max(2, +e.target.value))} className="input w-24" />
          </div>
          <DropZone onFiles={(fs) => { onDrop(fs); setItems(Array.from({ length: pageCount }, (_, i) => String(i + 1))); }} />
        </>
      ) : (
        <>
          <p className="text-sm text-slate-500">Dra sidorna till önskad ordning.</p>
          <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
            <SortableContext items={items} strategy={verticalListSortingStrategy}>
              <div className="space-y-1.5">
                {items.map((id) => (
                  <SortableItem key={id} id={id} label={`Sida ${id}`} />
                ))}
              </div>
            </SortableContext>
          </DndContext>
          <div className="flex gap-3">
            <ProcessButton onProcess={handleProcess} onDownload={() => tool.download('safedocs-omsorterad.pdf')} isProcessing={tool.isProcessing} isDone={tool.isDone} />
            <button className="btn-secondary" onClick={() => { clearFiles(); tool.reset(); setItems([]); }}>{t.actions.clear}</button>
          </div>
        </>
      )}
    </div>
  );
}
