/** Fixed wording of the Client Service Agreement, matching the uploaded Buzmark template.
 *  Renderer adds the service-specific parts (engaged services, Schedule A) around these clauses. */
export type AgreementClause = { title: string; body: string };

export const AGREEMENT_CLAUSES: AgreementClause[] = [
  {
    title: "PARTIES AND SERVICE PROVIDER",
    body: "This Client Service Agreement (\u201CAgreement\u201D) is made between Buzmark Management Consultants (\u201CBuzmark\u201D or \u201Cthe Service Provider\u201D) and the Client identified above.",
  },
  {
    title: "PURPOSE OF THE AGREEMENT",
    body: "The purpose of this Agreement is to establish the terms and conditions under which Buzmark Management Consultants will provide professional services to the Client. Services may include social media management, content creation, digital marketing campaigns, SEO, website solutions, logo and graphic design, branding and brand strategy, creative production, photography and videography, events and experiences, digital communication and marketing consultancy, and other services mutually agreed by the Parties.",
  },
  {
    title: "SCOPE OF SERVICES",
    body: "Buzmark agrees to provide the services specified in the agreed quotation, proposal, project brief or Statement of Work (SOW). The Client agrees to provide information, materials, approvals, access credentials and cooperation reasonably required to perform the services. Work outside the agreed scope may attract additional charges and will only commence after approval of the additional cost.",
  },
  {
    title: "CLIENT RESPONSIBILITIES",
    body: "The Client shall provide accurate information; supply required logos, images, brand guidelines, text and product information; provide necessary platform access; review and approve submitted work within a reasonable period; provide timely feedback; ensure supplied materials do not infringe third-party rights; make payments as agreed; and promptly communicate changes affecting the project.",
  },
  {
    title: "FEES AND PAYMENT",
    body: "The Client agrees to pay fees stated in the approved quotation, proposal, invoice or SOW. Unless otherwise agreed, Buzmark may require an initial deposit before work begins. Balances are payable according to the agreed schedule. Additional services and third-party costs such as advertising spend, domains, hosting, software, printing, transport or venue costs are separate unless expressly included.",
  },
  {
    title: "LATE PAYMENT",
    body: "Where payment is not made by the agreed due date, Buzmark may suspend services, pause delivery, withhold final deliverables and/or recover reasonable costs associated with the outstanding payment. Resumption may be subject to availability and a revised delivery schedule.",
  },
  {
    title: "PROJECT TIMELINES AND DELIVERY",
    body: "Buzmark shall make reasonable efforts to meet agreed timelines. Timelines may change because of late feedback or approvals, missing materials or access, scope changes, technical or third-party delays, or events beyond Buzmark's reasonable control.",
  },
  {
    title: "REVISIONS AND APPROVALS",
    body: "Unless otherwise stated in the quotation or SOW, the Client shall receive the number of reasonable revision rounds stated in the project documents. A substantial change in direction, concept, brief or scope may attract additional charges. Once a deliverable is approved, subsequent changes may be charged separately.",
  },
  {
    title: "SOCIAL MEDIA AND DIGITAL MARKETING",
    body: "Buzmark will provide services according to the agreed strategy, content calendar and scope. Social media platforms are operated by third parties and their algorithms, policies and features may change. Unless expressly guaranteed in writing, Buzmark does not guarantee specific follower numbers, leads, sales, engagement, impressions or revenue. The Client remains responsible for the accuracy and legality of information relating to its products and services.",
  },
  {
    title: "CONTENT APPROVAL",
    body: "Where Client approval is required, Buzmark may submit content, designs, captions, advertisements or other materials for review. The Client shall communicate required changes within the agreed review period. Once approved, the Client is responsible for factual information contained in the approved material unless an error was introduced by Buzmark.",
  },
  {
    title: "INTELLECTUAL PROPERTY",
    body: "Client-supplied trademarks, logos, photographs, documents and business information remain the property of the Client or their respective owners. Upon full payment, ownership or usage rights in final deliverables shall transfer to the Client to the extent specified in the quotation, proposal or SOW. Editable source files, raw footage, project files, templates and working files are not automatically included unless expressly stated. Third-party materials remain subject to their licences.",
  },
  {
    title: "PORTFOLIO AND MARKETING USE",
    body: "Unless the Client requests otherwise in writing, Buzmark may display completed work produced for the Client in its portfolio, website, social media, presentations and promotional materials. Confidential projects may be excluded from public display upon written request.",
  },
  {
    title: "CONFIDENTIALITY",
    body: "Both Parties agree to keep confidential non-public business, financial, technical, strategic, customer and proprietary information received during the engagement, except where disclosure is required by law, necessary to perform the services, already publicly available, or authorised by the other Party. This obligation continues after termination.",
  },
  {
    title: "DATA PROTECTION",
    body: "The Parties shall handle personal information responsibly and in accordance with applicable Kenyan data protection requirements. The Client shall have the necessary authority or consent to provide personal information to Buzmark where required.",
  },
  {
    title: "THIRD-PARTY SERVICES",
    body: "Buzmark may use third-party platforms, suppliers, contractors or service providers where reasonably necessary. Buzmark shall not be responsible for failures caused by third parties outside its reasonable control.",
  },
  {
    title: "CANCELLATION AND TERMINATION",
    body: "Either Party may terminate this Agreement by providing written notice of 3 days, unless otherwise specified in the applicable SOW. Buzmark may terminate or suspend services for non-payment, repeated failure to provide information or approvals, unlawful or unethical requests, material breach, or unreasonable legal or reputational risk. The Client shall pay for services completed and approved expenses incurred up to termination.",
  },
  {
    title: "REFUNDS",
    body: "Payments for services already performed, approved third-party expenses and committed project costs shall generally be non-refundable. Where a refund is applicable, the amount shall be determined based on work completed, expenses incurred and the applicable quotation or SOW.",
  },
  {
    title: "LIMITATION OF LIABILITY",
    body: "Buzmark shall perform its services with reasonable professional care. Buzmark shall not be liable for indirect or consequential losses arising from circumstances outside its reasonable control, including third-party platform changes, service interruptions, algorithm changes, cyber incidents affecting third-party platforms, or loss of business opportunities. Nothing in this Agreement excludes liability where prohibited by law.",
  },
  {
    title: "FORCE MAJEURE",
    body: "Neither Party shall be considered in breach where performance is prevented or materially delayed by circumstances beyond reasonable control, including natural disasters, fire, war, civil unrest, government action, widespread internet or telecommunications failure, serious technical failures, pandemics or similar extraordinary events.",
  },
  {
    title: "DISPUTE RESOLUTION",
    body: "The Parties shall first attempt to resolve disputes through good-faith discussion and negotiation. If unresolved, they may pursue mediation or another mutually agreed process. Where legal proceedings are necessary, the matter shall be handled under applicable Kenyan law and by a forum with appropriate jurisdiction.",
  },
  {
    title: "CHANGES TO THIS AGREEMENT",
    body: "Any amendment to this Agreement shall be made in writing and accepted by both Parties. Project-specific changes may be documented through an updated quotation, SOW, invoice, project brief or written confirmation.",
  },
  {
    title: "INDEPENDENT CONTRACTOR",
    body: "Buzmark Management Consultants is an independent service provider. Nothing in this Agreement creates employment, partnership, joint venture or agency between the Parties unless expressly agreed in writing.",
  },
  {
    title: "ENTIRE AGREEMENT",
    body: "This Agreement together with the applicable quotation, proposal, SOW, invoice and approved project brief constitutes the understanding between the Parties concerning the services. If a specific SOW conflicts with this Agreement, the SOW controls only for the particular project or service covered by it.",
  },
  {
    title: "GOVERNING LAW",
    body: "This Agreement shall be governed by and interpreted in accordance with the laws of the Republic of Kenya.",
  },
  {
    title: "ACCEPTANCE AND SIGNATURES",
    body: "By signing below, both Parties confirm that they have read, understood and agreed to the terms and conditions contained in this Client Service Agreement.",
  },
];
