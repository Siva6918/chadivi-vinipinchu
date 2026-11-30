import path from 'path'
import { buildFigmaConfig } from '@payloadcms/figma'
import { mcpPlugin } from '@payloadcms/plugin-mcp'
import { en as adminLanguage } from '@payloadcms/translations/languages/en'
import { fileURLToPath } from 'url'
import { Admins } from './collections/Admins'
import { Media } from './collections/Media'
import { Folders } from './collections/Folders'
import { Tags } from './collections/Tags'
import { PilotGroups, Users, Consents, Results, Events, PilotReminders, Reservations, Approvals, RequestLimits } from './collections/Pilot'
import { PilotControls } from './globals/PilotControls'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

export default buildFigmaConfig({
  admin: {
    user: Admins.slug,
    constrainWidth: true,
    dashboard: {
      widgets: [],
      defaultLayout: [
        { widgetSlug: 'activity', width: 'full' },
        { widgetSlug: 'collections', width: 'full' },
      ],
    },
    importMap: {
      baseDir: path.resolve(dirname),
    },
  },
  i18n: {
    fallbackLanguage: 'en',
    supportedLanguages: { 'en': adminLanguage },
  },
  collections: [Admins, Media, Folders, Tags, PilotGroups, Users, Consents, Results, Events, PilotReminders, Reservations, Approvals, RequestLimits],
  globals: [PilotControls],
  jobs: {
    deleteJobOnComplete: true,
    tasks: [{
      slug: 'eraseLearner',
      inputSchema: [{ name: 'learnerId', type: 'text', required: true }],
      retries: 3,
      handler: async ({ input, req }) => {
        // Trusted queued erasure; the route derives this ID from its own session.
        const found = await req.payload.find({ collection: 'users', where: { id: { equals: input.learnerId } }, limit: 1, overrideAccess: true, req })
        if (found.docs[0]) await req.payload.delete({ collection: 'users', id: found.docs[0].id, overrideAccess: true, req })
        return { output: {} }
      },
    }],
  },
  typescript: {
    outputFile: path.resolve(dirname, 'payload-types.ts'),
  },
  localization: {
    locales: [{ code: 'en', label: 'English' }],
    fallback: true,
    defaultLocale: 'en',
  },
  plugins: [mcpPlugin({})],
  figma: {},
})
