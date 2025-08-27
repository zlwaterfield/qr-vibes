import { i } from '@instantdb/react';

const _schema = i.schema({
  entities: {
    $users: i.entity({
      email: i.string().unique().indexed().optional(),
    }),
    qr_codes: i.entity({
      title: i.string(),
      destination_url: i.string(),
      short_id: i.string().unique().indexed(),
      created_at: i.number().indexed(),
      is_active: i.boolean(),
    }),
    clicks: i.entity({
      clicked_at: i.number().indexed(),
      ip_address: i.string().optional(),
      user_agent: i.string().optional(),
      referrer: i.string().optional(),
    }),
  },
  links: {
    qr_owner: {
      forward: { on: 'qr_codes', has: 'one', label: 'owner' },
      reverse: { on: '$users', has: 'many', label: 'qr_codes' },
    },
    click_qr: {
      forward: { on: 'clicks', has: 'one', label: 'qr_code' },
      reverse: { on: 'qr_codes', has: 'many', label: 'clicks' },
    },
  },
});

type _AppSchema = typeof _schema;
interface AppSchema extends _AppSchema {}
const schema: AppSchema = _schema;

export type { AppSchema };
export default schema;