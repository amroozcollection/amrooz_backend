import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { readFileSync } from 'fs';
import * as Handlebars from 'handlebars';
import { createTransport } from 'nodemailer';
import { join } from 'path';

interface TemplateMail {
  to: string;
  subject: string;
  template: string;
  context: Record<string, unknown>;
}

// The order confirmation template uses `eq` to stripe table rows.
Handlebars.registerHelper('eq', (a: unknown, b: unknown) => a === b);

/** Renders a Handlebars template from ./templates and sends it over SMTP. */
@Injectable()
export class MailerService {
  constructor(private readonly configService: ConfigService) {}

  async sendMail({ template, context, ...message }: TemplateMail): Promise<void> {
    const source = readFileSync(join(__dirname, 'templates', `${template}.hbs`), 'utf-8');
    const html = Handlebars.compile(source, { strict: true })(context);

    const transport = createTransport({
      host: this.configService.get<string>('MAIL_HOST'),
      port: Number(this.configService.get('MAIL_PORT')),
      secure: this.configService.get<string>('MAIL_SECURE') === 'true',
      auth: {
        user: this.configService.get<string>('MAIL_USER'),
        pass: this.configService.get<string>('MAIL_PASS'),
      },
    });

    await transport.sendMail({
      ...message,
      from: this.configService.get<string>('MAIL_FROM'),
      html,
    });
  }
}
