const MAX_FILE_SIZE_BYTES = 2 * 1024 * 1024; // 2 MB
const ALLOWED_EXTENSIONS = ['.txt', '.json', '.csv'];

export function sanitizeInputText(str) {
  if (typeof str !== 'string') return '';
  return str.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim();
}

export function validateUploadFile(file) {
  if (!file) return 'No file selected.';
  const lower = file.name.toLowerCase();
  const hasValidExt = ALLOWED_EXTENSIONS.some((ext) => lower.endsWith(ext));
  if (!hasValidExt) {
    return `Invalid file type. Allowed formats: ${ALLOWED_EXTENSIONS.join(', ')}`;
  }
  if (file.size > MAX_FILE_SIZE_BYTES) {
    return `File exceeds 2 MB limit (${(file.size / (1024 * 1024)).toFixed(2)} MB).`;
  }
  return null;
}

function parseCsvLine(line) {
  const result = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

function stripMarkdownCodeFences(text) {
  const trimmed = text.trim();
  const fenceMatch = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  return fenceMatch ? fenceMatch[1].trim() : trimmed;
}

export function parseMcqInput(rawText) {
  const cleaned = stripMarkdownCodeFences(sanitizeInputText(rawText));
  if (!cleaned) {
    return { items: [], errors: ['Input is empty. Paste text or upload a file first.'] };
  }

  // 1. Try JSON
  if (cleaned.startsWith('[') || cleaned.startsWith('{')) {
    try {
      const parsed = JSON.parse(cleaned);
      const arr = Array.isArray(parsed) ? parsed : [parsed];
      return validateMcqItems(arr);
    } catch (err) {
      return { items: [], errors: [`Invalid JSON syntax: ${err.message}`] };
    }
  }

  // 2. Try Plain-Text (Q: / A) / B) / C) / D) / Answer:)
  const lines = cleaned.split(/\r?\n/);
  const hasPlainTextMarkers = lines.some((l) => /^\s*(?:Q\s*:|Question\s*:)/i.test(l));
  if (hasPlainTextMarkers) {
    const blocks = [];
    let current = null;

    for (const rawLine of lines) {
      const line = rawLine.trim();
      if (!line) continue;

      const qMatch = line.match(/^(?:Q|Question)\s*:\s*(.+)$/i);
      if (qMatch) {
        if (current) blocks.push(current);
        current = { question: qMatch[1].trim(), optionsMap: {}, optionsOrder: [], rawAnswer: '' };
        continue;
      }

      if (!current) continue;

      const optMatch = line.match(/^([A-Da-d])\s*[).:]\s*(.+)$/);
      if (optMatch) {
        const letter = optMatch[1].toUpperCase();
        const text = optMatch[2].trim();
        current.optionsMap[letter] = text;
        current.optionsOrder.push(text);
        continue;
      }

      const ansMatch = line.match(/^Answer\s*:\s*(.+)$/i);
      if (ansMatch) {
        current.rawAnswer = ansMatch[1].trim();
        continue;
      }

      // Multi-line question continuation before options start
      if (current.optionsOrder.length === 0 && !current.rawAnswer) {
        current.question += `\n${line}`;
      }
    }
    if (current) blocks.push(current);

    const normalized = blocks.map((b) => {
      let resolvedAnswer = b.rawAnswer;
      const letterOnly = b.rawAnswer.match(/^([A-Da-d])[).]?$/);
      if (letterOnly) {
        const letter = letterOnly[1].toUpperCase();
        if (b.optionsMap[letter]) resolvedAnswer = b.optionsMap[letter];
      }
      return {
        question: b.question,
        options: b.optionsOrder,
        answer: resolvedAnswer,
      };
    });

    return validateMcqItems(normalized);
  }

  // 3. Try CSV (question,opt1,opt2,opt3,opt4,answer)
  const csvRows = lines.map((l) => l.trim()).filter(Boolean);
  const items = [];
  for (let i = 0; i < csvRows.length; i++) {
    const cols = parseCsvLine(csvRows[i]);
    if (i === 0 && cols[0].toLowerCase() === 'question') continue;
    if (cols.length >= 4) {
      const question = cols[0];
      const answer = cols[cols.length - 1];
      const options = cols.slice(1, cols.length - 1).filter(Boolean);
      items.push({ question, options, answer });
    } else {
      items.push({ question: cols[0] || '', options: [], answer: '' });
    }
  }
  return validateMcqItems(items);
}

function validateMcqItems(arr) {
  const items = [];
  const errors = [];

  if (!Array.isArray(arr) || arr.length === 0) {
    return { items: [], errors: ['No MCQ questions found in input.'] };
  }

  arr.forEach((raw, idx) => {
    const num = idx + 1;
    const question = sanitizeInputText(String(raw?.question ?? ''));
    const options = Array.isArray(raw?.options)
      ? raw.options.map((o) => sanitizeInputText(String(o ?? ''))).filter(Boolean)
      : [];
    const answer = sanitizeInputText(String(raw?.answer ?? ''));

    const rowErrors = [];
    if (!question) rowErrors.push('Missing question text');
    if (options.length < 2) rowErrors.push('Must provide at least 2 options');
    if (!answer) rowErrors.push('Missing answer');
    else if (options.length >= 2 && !options.includes(answer)) {
      rowErrors.push(`Answer "${answer}" does not match any option`);
    }

    if (rowErrors.length > 0) {
      errors.push(`Question #${num}: ${rowErrors.join('; ')}`);
    }
    items.push({
      index: num,
      question,
      options,
      answer,
      valid: rowErrors.length === 0,
      error: rowErrors.join('; '),
    });
  });

  return { items, errors };
}

export function parseProgramInput(rawText) {
  const cleaned = stripMarkdownCodeFences(sanitizeInputText(rawText));
  if (!cleaned) {
    return { items: [], errors: ['Input is empty. Paste text or upload a file first.'] };
  }

  // 1. Try JSON
  if (cleaned.startsWith('[') || cleaned.startsWith('{')) {
    try {
      const parsed = JSON.parse(cleaned);
      const arr = Array.isArray(parsed) ? parsed : [parsed];
      return validateProgramItems(arr);
    } catch (err) {
      return { items: [], errors: [`Invalid JSON syntax: ${err.message}`] };
    }
  }

  // 2. Try Plain-Text (Q: ... Expected Output: ... Language: ...)
  const lines = cleaned.split(/\r?\n/);
  const hasPlainTextMarkers = lines.some((l) => /^\s*(?:Q\s*:|Question\s*:)/i.test(l));
  if (hasPlainTextMarkers) {
    const blocks = [];
    let current = null;
    let mode = 'question';

    for (const rawLine of lines) {
      const trimmed = rawLine.trim();
      const qMatch = trimmed.match(/^(?:Q|Question)\s*:\s*(.+)$/i);
      if (qMatch) {
        if (current) blocks.push(current);
        current = { question: qMatch[1].trim(), expectedLines: [], language: 'python' };
        mode = 'question';
        continue;
      }

      if (!current) continue;

      const langMatch = trimmed.match(/^Language\s*:\s*(.+)$/i);
      if (langMatch) {
        current.language = langMatch[1].trim().toLowerCase() || 'python';
        continue;
      }

      const expMatch = trimmed.match(/^Expected\s*Output\s*:\s*(.*)$/i);
      if (expMatch) {
        mode = 'expected';
        if (expMatch[1].trim()) current.expectedLines.push(expMatch[1].trim());
        continue;
      }

      if (mode === 'question') {
        if (trimmed) current.question += `\n${trimmed}`;
      } else if (mode === 'expected') {
        // Preserve blank lines inside expected output only if already started, trim trailing spaces
        if (trimmed || current.expectedLines.length > 0) {
          current.expectedLines.push(rawLine.replace(/\s+$/g, ''));
        }
      }
    }
    if (current) blocks.push(current);

    const normalized = blocks.map((b) => ({
      question: b.question.trim(),
      expected_output: b.expectedLines.join('\n').trim(),
      language: b.language,
    }));

    return validateProgramItems(normalized);
  }

  // 3. Try CSV (question,expected_output,language)
  const csvRows = lines.map((l) => l.trim()).filter(Boolean);
  const items = [];
  for (let i = 0; i < csvRows.length; i++) {
    const cols = parseCsvLine(csvRows[i]);
    if (i === 0 && cols[0].toLowerCase() === 'question') continue;
    items.push({
      question: cols[0] || '',
      expected_output: (cols[1] || '').replace(/\\n/g, '\n'),
      language: (cols[2] || 'python').toLowerCase(),
    });
  }
  return validateProgramItems(items);
}

function validateProgramItems(arr) {
  const items = [];
  const errors = [];

  if (!Array.isArray(arr) || arr.length === 0) {
    return { items: [], errors: ['No Program Output questions found in input.'] };
  }

  arr.forEach((raw, idx) => {
    const num = idx + 1;
    const question = sanitizeInputText(String(raw?.question ?? ''));
    const expected_output = String(raw?.expected_output ?? '').replace(/\r\n/g, '\n').trimEnd();
    const language = sanitizeInputText(String(raw?.language || 'python')).toLowerCase() || 'python';

    const rowErrors = [];
    if (!question) rowErrors.push('Missing question text');
    if (!expected_output.trim()) rowErrors.push('Missing expected_output');

    if (rowErrors.length > 0) {
      errors.push(`Question #${num}: ${rowErrors.join('; ')}`);
    }
    items.push({
      index: num,
      question,
      expected_output,
      language,
      valid: rowErrors.length === 0,
      error: rowErrors.join('; '),
    });
  });

  return { items, errors };
}
