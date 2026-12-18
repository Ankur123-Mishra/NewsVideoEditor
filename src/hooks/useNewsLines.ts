import {useEffect, useMemo, useRef, useState} from 'react';
import {useAppDispatch, useAppSelector} from './redux';
import {
  addHeadline,
  removeHeadline,
  updateHeadline,
} from '../store/slices/frameEditorSlice';
import {
  selectActiveProject,
  upsertLocalProject,
} from '../store/slices/projectsSlice';
import {createId} from '../utils/id';
import type {HeadlineItem} from '../types';

export type NewsLineKind = 'headline' | 'ticker';

function splitKeepEmpty(text: string): string[] {
  if (!text) {
    return [''];
  }
  return text.split('\n');
}

function useStableIds(count: number, prefix: string): string[] {
  const idsRef = useRef<string[]>([]);
  if (idsRef.current.length < count) {
    while (idsRef.current.length < count) {
      idsRef.current.push(createId(prefix));
    }
  } else if (idsRef.current.length > count) {
    idsRef.current = idsRef.current.slice(0, count);
  }
  return idsRef.current;
}

export function useNewsLines() {
  const dispatch = useAppDispatch();
  const editor = useAppSelector(s => s.frameEditor);
  const project = useAppSelector(selectActiveProject);
  const isTemplate = editor.studioKind === 'template';
  const [focusId, setFocusId] = useState<string | null>(null);
  const [pendingFocus, setPendingFocus] = useState<NewsLineKind | null>(null);

  useEffect(() => {
    if (isTemplate) {
      return;
    }
    if (editor.headlines.top.length === 0) {
      dispatch(addHeadline({position: 'top', id: createId('hl')}));
    }
    if (editor.headlines.bottom.length === 0) {
      dispatch(addHeadline({position: 'bottom', id: createId('hl')}));
    }
  }, [
    dispatch,
    editor.headlines.bottom.length,
    editor.headlines.top.length,
    isTemplate,
  ]);

  const templateHeadlineTexts = useMemo(
    () => splitKeepEmpty(project?.headlines.main.text ?? ''),
    [project?.headlines.main.text],
  );
  const templateTickerTexts = useMemo(() => {
    const messages = project?.ticker.messages ?? [];
    if (messages.length === 0) {
      return [''];
    }
    return messages.map(m => m.text);
  }, [project?.ticker.messages]);

  const headlineIds = useStableIds(templateHeadlineTexts.length, 'hl');
  const tickerIds = useStableIds(templateTickerTexts.length, 'tk');

  const headlineLines: HeadlineItem[] = isTemplate
    ? templateHeadlineTexts.map((text, i) => ({id: headlineIds[i], text}))
    : editor.headlines.top.length > 0
      ? editor.headlines.top
      : [{id: 'hl_pending_top', text: ''}];

  const tickerLines: HeadlineItem[] = isTemplate
    ? templateTickerTexts.map((text, i) => ({id: tickerIds[i], text}))
    : editor.headlines.bottom.length > 0
      ? editor.headlines.bottom
      : [{id: 'hl_pending_bottom', text: ''}];

  useEffect(() => {
    if (!pendingFocus) {
      return;
    }
    const lines = pendingFocus === 'headline' ? headlineLines : tickerLines;
    const last = lines[lines.length - 1];
    if (last) {
      setFocusId(last.id);
    }
    setPendingFocus(null);
  }, [headlineLines, pendingFocus, tickerLines]);

  const patchProject = (patch: Partial<NonNullable<typeof project>>) => {
    if (!project) {
      return;
    }
    dispatch(
      upsertLocalProject({
        ...project,
        ...patch,
        updatedAt: new Date().toISOString(),
      }),
    );
  };

  const persistTemplateHeadlines = (texts: string[]) => {
    if (!project) {
      return;
    }
    patchProject({
      headlines: {
        ...project.headlines,
        main: {...project.headlines.main, text: texts.join('\n')},
      },
    });
  };

  const persistTemplateTicker = (texts: string[]) => {
    if (!project) {
      return;
    }
    patchProject({
      ticker: {
        ...project.ticker,
        messages: texts.map((text, i) => ({
          id: project.ticker.messages[i]?.id ?? createId('t'),
          text,
        })),
      },
    });
  };

  const addLine = (kind: NewsLineKind) => {
    if (isTemplate) {
      if (kind === 'headline') {
        persistTemplateHeadlines([...templateHeadlineTexts, '']);
      } else {
        persistTemplateTicker([...templateTickerTexts, '']);
      }
      setPendingFocus(kind);
      return;
    }
    const id = createId('hl');
    setFocusId(id);
    dispatch(
      addHeadline({position: kind === 'headline' ? 'top' : 'bottom', id}),
    );
  };

  const changeLine = (kind: NewsLineKind, id: string, text: string) => {
    if (isTemplate) {
      if (kind === 'headline') {
        const index = headlineLines.findIndex(line => line.id === id);
        if (index < 0) {
          return;
        }
        const next = templateHeadlineTexts.slice();
        next[index] = text;
        persistTemplateHeadlines(next);
        return;
      }
      const index = tickerLines.findIndex(line => line.id === id);
      if (index < 0) {
        return;
      }
      const next = templateTickerTexts.slice();
      next[index] = text;
      persistTemplateTicker(next);
      return;
    }
    const position = kind === 'headline' ? 'top' : 'bottom';
    if (id === 'hl_pending_top' || id === 'hl_pending_bottom') {
      const nextId = createId('hl');
      dispatch(addHeadline({position, id: nextId}));
      dispatch(updateHeadline({position, id: nextId, text}));
      return;
    }
    dispatch(updateHeadline({position, id, text}));
  };

  const removeLine = (kind: NewsLineKind, id: string) => {
    if (isTemplate) {
      if (kind === 'headline') {
        const index = headlineLines.findIndex(line => line.id === id);
        if (index < 0) {
          return;
        }
        const next = templateHeadlineTexts.filter((_, i) => i !== index);
        headlineIds.splice(index, 1);
        persistTemplateHeadlines(next.length > 0 ? next : ['']);
        return;
      }
      const index = tickerLines.findIndex(line => line.id === id);
      if (index < 0) {
        return;
      }
      const next = templateTickerTexts.filter((_, i) => i !== index);
      tickerIds.splice(index, 1);
      persistTemplateTicker(next.length > 0 ? next : ['']);
      return;
    }
    const position = kind === 'headline' ? 'top' : 'bottom';
    dispatch(removeHeadline({position, id}));
    if (editor.headlines[position].length <= 1) {
      dispatch(addHeadline({position, id: createId('hl')}));
    }
  };

  return {
    headlineLines,
    tickerLines,
    focusId,
    addLine,
    changeLine,
    removeLine,
  };
}
