import type { CollectionConfig } from "payload";

import { isAdmin, isStaff } from "@/access";

/**
 * Project briefs, from the /briefus form or from Wit, the site chat. Created only by the server routes
 * (src/app/(frontend)/api/brief and api/chat), never by the public API.
 */
export const FormSubmissions: CollectionConfig = {
  slug: "form-submissions",
  labels: { singular: "Brief", plural: "Briefs" },
  admin: {
    group: "Content",
    useAsTitle: "fullName",
    defaultColumns: ["fullName", "email", "source", "status", "createdAt"],
    description: "Project briefs sent through the contact form. Personal data: delete when no longer needed.",
  },
  access: {
    create: () => false,
    read: isStaff,
    update: isStaff,
    delete: isAdmin,
  },
  timestamps: true,
  fields: [
    { name: "fullName", type: "text", required: true, maxLength: 120, admin: { readOnly: true } },
    { name: "email", type: "email", required: true, admin: { readOnly: true } },
    { name: "phone", type: "text", required: true, maxLength: 40, admin: { readOnly: true } },
    {
      name: "services",
      type: "array",
      labels: { singular: "Service", plural: "Services requested" },
      admin: { readOnly: true },
      fields: [{ name: "label", type: "text", required: true, maxLength: 80 }],
    },
    { name: "company", type: "text", maxLength: 160, admin: { readOnly: true } },
    {
      name: "summary",
      type: "textarea",
      maxLength: 2000,
      admin: { readOnly: true, description: "Wit's summary of what the visitor needs (chat briefs only)." },
    },
    {
      name: "answers",
      type: "array",
      labels: { singular: "Answer", plural: "Questionnaire answers" },
      admin: { readOnly: true, description: "Everything the visitor answered in the chat, latest round included." },
      fields: [
        { name: "section", type: "text", maxLength: 80 },
        { name: "question", type: "text", required: true, maxLength: 300 },
        { name: "answer", type: "textarea", required: true, maxLength: 2000 },
      ],
    },
    {
      name: "attribution",
      type: "group",
      label: "Where it came from",
      admin: { description: "Page, referrer and UTM parameters the visitor arrived with." },
      fields: [
        { name: "pageUrl", type: "text", maxLength: 500, admin: { readOnly: true } },
        { name: "referrer", type: "text", maxLength: 500, admin: { readOnly: true } },
        {
          type: "row",
          fields: [
            { name: "utmSource", type: "text", maxLength: 120, admin: { readOnly: true } },
            { name: "utmMedium", type: "text", maxLength: 120, admin: { readOnly: true } },
            { name: "utmCampaign", type: "text", maxLength: 120, admin: { readOnly: true } },
          ],
        },
        {
          type: "row",
          fields: [
            { name: "utmTerm", type: "text", maxLength: 120, admin: { readOnly: true } },
            { name: "utmContent", type: "text", maxLength: 120, admin: { readOnly: true } },
          ],
        },
      ],
    },
    {
      name: "source",
      type: "select",
      defaultValue: "form",
      required: true,
      options: [
        { label: "Brief Us form", value: "form" },
        { label: "Wit (site chat)", value: "chat" },
      ],
      admin: { position: "sidebar", readOnly: true },
    },
    {
      name: "chatRef",
      type: "text",
      maxLength: 64,
      index: true,
      admin: {
        position: "sidebar",
        readOnly: true,
        description: "Links later chat rounds to this brief, so they update it instead of adding a new one.",
      },
    },
    {
      name: "status",
      type: "select",
      defaultValue: "new",
      required: true,
      options: [
        { label: "New", value: "new" },
        { label: "Contacted", value: "contacted" },
        { label: "Archived", value: "archived" },
      ],
      admin: { position: "sidebar" },
    },
    {
      name: "emailed",
      type: "checkbox",
      defaultValue: false,
      admin: { position: "sidebar", readOnly: true, description: "Whether the team notification email was sent." },
    },
  ],
};
