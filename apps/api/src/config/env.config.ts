import { ConfigModuleOptions } from '@nestjs/config';
import * as path from 'path';

export const envConfig: ConfigModuleOptions = {
  isGlobal: true,
  envFilePath: path.resolve(__dirname, '../../../../.env'),
};
