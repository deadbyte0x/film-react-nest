import { LoggerService, Injectable } from '@nestjs/common';

export type Level = 'log' | 'error' | 'warn' | 'debug' | 'verbose' | 'fatal'

@Injectable()
export class JsonLogger implements LoggerService {
  private formatMessage(level: Level, message: any, ...optionalParams: any[]) {
    return JSON.stringify({ level, message, ...optionalParams });
  }

  log(message: any, ...optionalParams: any[]) {
    console.log(this.formatMessage('log', message, ...optionalParams));
  }

error(message: any, ...optionalParams: any[]) {
    console.log(this.formatMessage('error', message, ...optionalParams))
}

warn(message: any, ...optionalParams: any[]) {
    console.log(this.formatMessage('warn', message, ...optionalParams))
}
}