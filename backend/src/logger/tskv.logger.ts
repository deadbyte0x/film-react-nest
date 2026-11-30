import { LoggerService, Injectable } from '@nestjs/common';

const ESC: Record<string, string> = {
  '\\': '\\\\', '\t': '\\t', '\n': '\\n', '\r': '\\r',
};
const esc = (v: string) => v.replace(/[\\\t\n\r]/g, (c) => ESC[c]);

@Injectable()
export class TskvLogger implements LoggerService {
  private formatMessage(level: string, message: unknown, params: unknown[]) {
    const fields: Record<string, unknown> = {
      timestamp: new Date().toISOString(),
      level,
      message: message instanceof Error ? message.stack : message,
    };
    if (params.length) fields.params = params;

    const pairs = Object.entries(fields).map(([k, v]) => {
      const str = typeof v === 'string' ? v : JSON.stringify(v);
      return `${esc(k)}=${esc(str ?? '')}`;
    });
    return ['tskv', ...pairs].join('\t');
  }

  log(message: any, ...params: any[]) {
    console.log(this.formatMessage('log', message, params));
  }
  error(message: any, ...params: any[]) {
    console.error(this.formatMessage('error', message, params));
  }
  warn(message: any, ...params: any[]) {
    console.warn(this.formatMessage('warn', message, params));
  }
  debug(message: any, ...params: any[]) {
    console.debug(this.formatMessage('debug', message, params));
  }
}