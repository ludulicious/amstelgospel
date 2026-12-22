import { defineCollection, defineContentConfig, z } from '@nuxt/content'

const pageName = z
  .string()
  .trim()
  .optional()
  .editor({ label: 'Name' })
  .describe(
    'Internal name shown in Studio; does not change the website heading or URL',
  )

const image = z.object({
  src: z.string().editor({ input: 'media' }),
  alt: z.string(),
})
const photoDisplay = z.enum(['Hele foto', 'Vul het kader'])
const photoFocus = z
  .enum([
    'Midden',
    'Linksboven',
    'Boven',
    'Rechtsboven',
    'Links',
    'Rechts',
    'Linksonder',
    'Onder',
    'Rechtsonder',
  ])
  .optional()
  .describe('Bij Vul het kader blijft dit deel van de foto in beeld.')

const headerPhoto = image.extend({
  weergave: photoDisplay.default('Hele foto'),
  focuspunt: photoFocus,
})
const homePhoto = headerPhoto.extend({
  weergave: photoDisplay.default('Vul het kader'),
})

const link = z.object({ label: z.string(), to: z.string() })
const studioConfig = z
  .object({
    story: z.boolean().optional(),
    blocks: z
      .array(
        z.object({
          id: z.string(),
          label: z.string(),
          type: z.enum(['markdown', 'fields']),
          component: z.string().optional(),
          slot: z.string().optional(),
          field: z.string().optional(),
        }),
      )
      .optional(),
  })
  .optional()
  .editor({ hidden: true })

const section = z.object({
  id: z.string().uuid(),
  version: z.literal('1.0.0'),
  studioAvailability: z
    .object({
      window: z
        .object({
          start: z.string().datetime({ offset: true }).optional(),
          end: z.string().datetime({ offset: true }).optional(),
          timeZone: z.string(),
        })
        .optional(),
    })
    .passthrough()
    .optional(),
})
const homeSections = z.array(
  z.discriminatedUnion('blockId', [
    section.extend({
      blockId: z.literal('@amstelgospel/concert'),
      data: z.object({
        visible: z.boolean(),
        title: z.string().min(1),
        description: z.string(),
        eyebrow: z.string(),
        content: z.string(),
        image: homePhoto,
        link,
      }),
    }),
    section.extend({
      blockId: z.literal('@amstelgospel/press'),
      data: z.object({
        visible: z.boolean(),
        collage: z.array(image).max(3).optional(),
        collageCaption: z.string().optional(),
        infoLink: link.optional(),
        title: z.string().min(1),
        description: z.string(),
        content: z.string(),
        closing: z.string(),
        broadcastAt: z.string().optional(),
        broadcastUrl: z.string().optional(),
        image: homePhoto.optional(),
      }),
    }),
    section.extend({
      blockId: z.literal('@amstelgospel/hero'),
      data: homePhoto.extend({
        visible: z.boolean(),
        eyebrow: z.string(),
        headline: z.array(z.string()),
        intro: z.string(),
        primary: link,
        secondary: link,
      }),
    }),
    section.extend({
      blockId: z.literal('@amstelgospel/strip'),
      data: z.object({
        visible: z.boolean(),
        label: z.string(),
        items: z.array(z.string()),
      }),
    }),
    section.extend({
      blockId: z.literal('@amstelgospel/about'),
      data: z.object({
        visible: z.boolean(),
        eyebrow: z.string(),
        title: z.string(),
        text: z.string(),
        image: homePhoto,
        link,
      }),
    }),
    section.extend({
      blockId: z.literal('@amstelgospel/agenda'),
      data: z.object({
        visible: z.boolean(),
        title: z.string(),
        link,
        publicLabel: z.string(),
        privateLabel: z.string(),
        emptyText: z.string(),
      }),
    }),
    section.extend({
      blockId: z.literal('@amstelgospel/join'),
      data: z.object({
        visible: z.boolean(),
        title: z.string(),
        text: z.string(),
        link,
        words: z.array(z.string()),
      }),
    }),
  ]),
)

const eventRecap = z
  .object({
    title: z
      .string()
      .optional()
      .editor({ label: 'Titel terugblik' })
      .describe(
        'Optionele kop voor na afloop; zonder titel wordt de titel van het evenement gebruikt.',
      ),
    summary: z
      .string()
      .optional()
      .editor({ input: 'textarea', label: 'Korte inleiding' })
      .describe('Optionele introductietekst onder de kop in de terugblik.'),
    report: z
      .string()
      .optional()
      // Marpos Studio renders its rich Markdown editor for input: 'markdown'.
      .editor({ input: 'markdown' as 'textarea', label: 'Verslag' })
      .describe(
        'Verslag van het afgelopen evenement in Markdown. Zonder verslag blijft de oorspronkelijke tekst zichtbaar.',
      ),
    photosTitle: z
      .string()
      .optional()
      .editor({ label: 'Kop fotoselectie' })
      .describe('Optionele kop boven de geselecteerde foto’s.'),
    photosCaption: z
      .string()
      .optional()
      .editor({ label: 'Bijschrift of fotocredit' })
      .describe('Optioneel bijschrift of fotocredit bij de fotoselectie.'),
    photos: z
      .array(image)
      .default([])
      .editor({ label: 'Fotoselectie uit mediabibliotheek' })
      .describe(
        'Kies één of meer foto’s uit de mediabibliotheek voor de terugblik.',
      ),
    video: z
      .object({
        src: z
          .string()
          .optional()
          .editor({ input: 'media', label: 'Aftermovie / terugblikvideo' })
          .describe(
            'Optionele YouTube-link of videobestand voor de terugblik na afloop.',
          ),
      })
      .optional(),
  })
  .optional()

// Nuxt Content maps integer schemas to TEXT; use number for numeric SQL sorting.
const sortOrder = z.number().nonnegative().default(0)
export default defineContentConfig({
  collections: {
    home: defineCollection({
      type: 'page',
      source: '1.home/1.home.md',
      schema: z.object({
        pageName,
        title: z.string(),
        description: z.string(),
        motion: z.object({ play: z.string(), pause: z.string() }),
        studio: studioConfig,
        sections: homeSections,
      }),
    }),
    menu: defineCollection({
      type: 'page',
      source: '1.home/2.menu.md',
      schema: z.object({
        pageName,
        title: z.string(),
        studio: studioConfig,
        action: link.extend({
          icon: z.string().min(1),
          visible: z.boolean().default(true),
          placements: z
            .array(z.enum(['desktop', 'mobile', 'footer']))
            .default(['desktop', 'mobile']),
          external: z.boolean().default(false),
        }),
        items: z.array(
          link.extend({
            icon: z.string().min(1),
            visible: z.boolean().default(true),
            placements: z
              .array(z.enum(['desktop', 'mobile', 'footer']))
              .default(['desktop', 'mobile']),
            external: z.boolean().default(false),
          }),
        ),
      }),
    }),
    information: defineCollection({
      type: 'page',
      source: {
        include: '2.information/*.md',
        prefix: '/',
      },
      schema: z.object({
        pageName,
        title: z.string(),
        tagline: z.string().optional(),
        description: z.string(),
        eyebrow: z.string(),
        image: headerPhoto,
        action: link.optional(),
        studio: studioConfig,
        information: z
          .object({
            eyebrow: z.string(),
            title: z.string(),
            when: z.object({
              label: z.string(),
              day: z.string(),
              time: z.string(),
            }),
            where: z.object({
              label: z.string(),
              venue: z.string(),
              address: z.string(),
            }),
            membership: z.object({
              label: z.string(),
              cost: z.string(),
              trial: z.string(),
            }),
            notice: z.string(),
          })
          .optional(),
        layout: z
          .enum([
            'story',
            'join',
            'booking',
            'support',
            'media',
            'agenda',
            'faq',
          ])
          .default('story'),
      }),
    }),
    events: defineCollection({
      type: 'page',
      source: { include: '3.events/*.md', prefix: '/agenda' },
      schema: z.object({
        pageName,
        title: z.string(),
        tagline: z.string().optional(),
        description: z.string(),
        schedule: z
          .array(
            z.object({
              date: z
                .string()
                .date()
                .describe('Event date in YYYY-MM-DD format'),
              time: z.string().trim().min(1),
            }),
          )
          .min(1)
          .default([{ date: '', time: '' }]),
        location: z.string(),
        city: z.string(),
        access: z.enum(['public', 'private']),
        ticketStatus: z.string(),
        ticketUrl: z.string().optional(),
        image: headerPhoto.optional(),
        video: z
          .object({
            src: z
              .string()
              .editor({ input: 'media', label: 'Promotievideo' })
              .describe(
                'Optionele promotievideo (YouTube-link of videobestand) voorafgaand aan het evenement.',
              ),
          })
          .optional(),
        studio: studioConfig,
        recap: eventRecap,
      }),
    }),
    photos: defineCollection({
      type: 'data',
      source: { include: '4.photos/*.yml', exclude: ['**/.navigation.yml'] },
      schema: z.object({
        pageName,
        title: z.string().min(1),
        visible: z.boolean().default(true),
        order: sortOrder,
        image: image.extend({ originalSrc: z.string().optional() }),
        thumbnail: image.optional(),
        categories: z.array(z.string().trim().min(1)).default([]),
        credit: z.string().optional(),
      }),
    }),
    videos: defineCollection({
      type: 'data',
      source: { include: '5.videos/*.yml', exclude: ['**/.navigation.yml'] },
      schema: z.object({
        pageName,
        title: z.string().min(1),
        order: sortOrder,
        visible: z.boolean().default(true),
        categories: z.array(z.string().trim().min(1)).default([]),
        youtubeId: z.string().regex(/^[A-Za-z0-9_-]{11}$/),
        image: image.optional(),
      }),
    }),
    faq: defineCollection({
      type: 'data',
      source: { include: '6.faq/*.yml', exclude: ['**/.navigation.yml'] },
      schema: z.object({
        pageName,
        title: z.string().min(1),
        content: z.string().min(1),
        order: sortOrder,
        category: z
          .enum(['Inhuren', 'Meezingen', 'Optredens', 'Algemeen'])
          .default('Algemeen'),
        visible: z.boolean().default(true),
      }),
    }),
    site: defineCollection({
      type: 'page',
      source: '7.settings/site.md',
      schema: z.object({
        pageName,
        name: z.string(),
        tagline: z.string(),
        email: z.string(),
        phone: z.string(),
        phoneLink: z.string(),
        contactName: z.string(),
        footerTitle: z.string(),
        footerText: z.string(),
        studio: studioConfig,
        copy: z.object({
          bookingEyebrow: z.string(),
          bookingTitle: z.string(),
          faqLink: z.string(),
          upcomingFilter: z.string(),
          pastFilter: z.string(),
          bookingFaqTitle: z.string(),
          allFaqLink: z.string(),
          joinFaqTitle: z.string(),
          faqAllLabel: z.string(),
          faqFilterLabel: z.string(),
          faqEmptyText: z.string(),
          eventBackLink: z.string(),
          eventPracticalTitle: z.string(),
          eventWhenLabel: z.string(),
          eventWhereLabel: z.string(),
          ticketLink: z.string(),
          broadcastLinkLabel: z.string(),
          broadcastLinkPending: z.string(),
          questionLink: z.string(),
          eventPrivateLabel: z.string(),
          eventPublicLabel: z.string(),
          eventRecapEyebrow: z.string(),
          eventRecapReportEyebrow: z.string(),
          eventArchiveTitle: z.string(),
          eventEndedNotice: z.string(),
          eventRecapPhotosTitle: z.string(),
          eventMoreEventsLink: z.string(),
          eventMoreMediaLink: z.string(),
          formTitle: z.string(),
          formIntro: z.string(),
          privacyLink: z.string(),
          formSubmit: z.string(),
          formSuccess: z.string(),
          formSuccessTitle: z.string(),
          formSendAnother: z.string(),
          formSendError: z.string(),
          formVerificationError: z.string(),
          draftTitle: z.string(),
          draftIntro: z.string(),
          draftSentenceEnd: z.string(),
          draftOpenLink: z.string(),
          clipboardError: z.string(),
          draftPreview: z.string(),
          nameLabel: z.string(),
          emailLabel: z.string(),
          phoneLabel: z.string(),
          subjectLabel: z.string(),
          messageLabel: z.string(),
          consentLabel: z.string(),
          nameError: z.string(),
          emailError: z.string(),
          subjectError: z.string(),
          messageError: z.string(),
          consentError: z.string(),
          bookingSubject: z.string(),
          joinSubject: z.string(),
          donationSubject: z.string(),
          otherSubject: z.string(),
          bookingMessageHint: z.string(),
          joinMessageHint: z.string(),
          choirExperienceLabel: z.string(),
          choirExperienceYes: z.string(),
          choirExperienceNo: z.string(),
          choirExperienceError: z.string(),
          voicePartLabel: z.string(),
          voicePartPlaceholder: z.string(),
          voicePartError: z.string(),
          ageGroupLabel: z.string(),
          ageGroupPlaceholder: z.string(),
          ageGroupError: z.string(),
          copiedLabel: z.string(),
          copyLabel: z.string(),
          photosTitle: z.string(),
          photosFilterLabel: z.string(),
          previousPhotoLabel: z.string(),
          nextPhotoLabel: z.string(),
          photosAllLabel: z.string(),
          videosTitle: z.string(),
          videosSubtitle: z.string(),
          youtubeNotice: z.string(),
          videosFilterLabel: z.string(),
          videosAllLabel: z.string(),
          homeLinkLabel: z.string(),
          desktopNavLabel: z.string(),
          mobileNavLabel: z.string(),
          closeMenuLabel: z.string(),
          openMenuLabel: z.string(),
          cookieTitle: z.string(),
          cookieText: z.string(),
          cookieAcceptLabel: z.string(),
          cookieRejectLabel: z.string(),
          cookiePrivacyLabel: z.string(),
          cookieSettingsLabel: z.string(),
          footerEyebrow: z.string(),
          footerHomeLabel: z.string(),
          footerNavLabel: z.string(),
          pastEmptyText: z.string(),
          upcomingEmptyText: z.string(),
          privateEventLabel: z.string(),
          publicEventLabel: z.string(),
          photoCount: z.string(),
          enlargePhotoLabel: z.string(),
          playVideoLabel: z.string(),
          copyrightText: z.string(),
          emailTemplate: z.string(),
          phoneNotProvided: z.string(),
          questionSubject: z.string(),
        }),
      }),
    }),
  },
})
