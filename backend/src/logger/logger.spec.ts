// tskv.logger.spec.ts
import { TskvLogger } from './tskv.logger';
import { JsonLogger } from './json.logger';

function parse(line: string) {
  const [prefix, ...pairs] = line.split('\t');
  const fields: Record<string, string> = {};
  const keys: string[] = [];
  for (const pair of pairs) {
    const idx = pair.indexOf('=');
    const key = pair.slice(0, idx);
    fields[key] = pair.slice(idx + 1);
    keys.push(key);
  }
  return { prefix, fields, keys };
}

describe('TskvLogger', () => {
  let logger: TskvLogger;
  let spies: Record<'log' | 'error' | 'warn' | 'debug', jest.SpyInstance>;

  beforeEach(() => {
    jest.useFakeTimers().setSystemTime(new Date('2026-11-21T10:00:00.000Z'));
    logger = new TskvLogger();
    spies = {
      log: jest.spyOn(console, 'log').mockImplementation(() => {}),
      error: jest.spyOn(console, 'error').mockImplementation(() => {}),
      warn: jest.spyOn(console, 'warn').mockImplementation(() => {}),
      debug: jest.spyOn(console, 'debug').mockImplementation(() => {}),
    };
  });

  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  const lastLine = (spy: jest.SpyInstance): string =>
    spy.mock.calls[spy.mock.calls.length - 1][0];

  describe('формат', () => {
    it('начинается с tskv и разделяет поля табами', () => {
      logger.log('hello');
      const { prefix, keys } = parse(lastLine(spies.log));

      expect(prefix).toBe('tskv');
      expect(keys.length).toBeGreaterThan(0);
    });

    it('содержит timestamp в ISO, level и message', () => {
      logger.log('hello');
      const { fields } = parse(lastLine(spies.log));

      expect(fields.timestamp).toBe('2026-11-21T10:00:00.000Z');
      expect(fields.level).toBe('log');
      expect(fields.message).toBe('hello');
    });

    it('сохраняет порядок полей: timestamp, level, message, params', () => {
      logger.log('hello', 'extra');

      expect(parse(lastLine(spies.log)).keys).toEqual([
        'timestamp',
        'level',
        'message',
        'params',
      ]);
    });

    it('всегда пишет одну строку', () => {
      logger.log('line1\nline2\r\nline3');

      expect(lastLine(spies.log)).not.toMatch(/[\n\r]/);
    });
  });

  describe('маршрутизация по console', () => {
    it.each(['log', 'error', 'warn', 'debug'] as const)(
      '%s() пишет в console.%s с level=%s',
      (method) => {
        logger[method]('msg');

        expect(spies[method]).toHaveBeenCalledTimes(1);
        expect(parse(lastLine(spies[method])).fields.level).toBe(method);
      },
    );

    it('error и warn не уходят в console.log', () => {
      logger.error('e');
      logger.warn('w');

      expect(spies.log).not.toHaveBeenCalled();
    });
  });

  describe('экранирование', () => {
    it('экранирует таб и не добавляет лишнее поле', () => {
      logger.log('a\tb');
      const line = lastLine(spies.log);

      expect(parse(line).fields.message).toBe('a\\tb');
      expect(line.split('\t')).toHaveLength(4); // tskv + timestamp + level + message
    });

    it('экранирует \\n и \\r', () => {
      logger.log('a\nb\rc');

      expect(parse(lastLine(spies.log)).fields.message).toBe('a\\nb\\rc');
    });

    it('экранирует обратный слеш без двойного экранирования', () => {
      logger.log('C:\\temp');

      expect(parse(lastLine(spies.log)).fields.message).toBe('C:\\\\temp');
    });

    it('не ломается на знаке = в значении', () => {
      logger.log('a=b=c');

      expect(parse(lastLine(spies.log)).fields.message).toBe('a=b=c');
    });
  });

  describe('params', () => {
    it('не добавляет params, если доп. аргументов нет', () => {
      logger.log('hello');

      expect(parse(lastLine(spies.log)).fields.params).toBeUndefined();
    });

    it('складывает все доп. аргументы в params как JSON-массив', () => {
      logger.log('hello', { a: 1 }, 'AppService');

      expect(parse(lastLine(spies.log)).fields.params).toBe(
        '[{"a":1},"AppService"]',
      );
    });

    it('error(message, stack, context) кладёт stack и context в params', () => {
      logger.error('boom', 'trace', 'AppService');

      expect(parse(lastLine(spies.error)).fields.params).toBe(
        '["trace","AppService"]',
      );
    });
  });

  describe('Error в message', () => {
    it('пишет stack в message одной строкой', () => {
      logger.error(new Error('boom'));
      const line = lastLine(spies.error);
      const { fields } = parse(line);

      expect(fields.message).toContain('Error: boom');
      expect(fields.message).toContain('\\n');
      expect(line).not.toMatch(/\n/);
    });
  });

  describe('нестроковые значения', () => {
    it('сериализует объект в JSON', () => {
      logger.log({ user: 'wiseway', id: 1 });

      expect(parse(lastLine(spies.log)).fields.message).toBe(
        '{"user":"wiseway","id":1}',
      );
    });

    it('сериализует число и boolean', () => {
      logger.log(42);
      expect(parse(lastLine(spies.log)).fields.message).toBe('42');

      logger.log(false);
      expect(parse(lastLine(spies.log)).fields.message).toBe('false');
    });

    it('undefined даёт пустое значение и не падает', () => {
      expect(() => logger.log(undefined)).not.toThrow();
      expect(parse(lastLine(spies.log)).fields.message).toBe('');
    });
  });
});

describe('JsonLogger', () => {
  let logger: JsonLogger;

  let consoleSpy: jest.SpyInstance;

  beforeEach(() => {
    logger = new JsonLogger();
    consoleSpy = jest.spyOn(console, 'log').mockImplementation();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  describe('log', () => {
    it('should log message as JSON', () => {
      logger.log('Application started');

      expect(consoleSpy).toHaveBeenCalledWith(
        JSON.stringify({
          level: 'log',
          message: 'Application started',
        }),
      );
    });
  });

  describe('error', () => {
    it('should log error message as JSON', () => {
      logger.error('Something went wrong');

      expect(consoleSpy).toHaveBeenCalledWith(
        JSON.stringify({
          level: 'error',
          message: 'Something went wrong',
        }),
      );
    });
  });

  describe('warn', () => {
    it('should log warning message as JSON', () => {
      logger.warn('Deprecated method');

      expect(consoleSpy).toHaveBeenCalledWith(
        JSON.stringify({
          level: 'warn',
          message: 'Deprecated method',
        }),
      );
    });
  });
});
