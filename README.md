# Typeform PDF Generator

This Next.js application embeds a Typeform and automatically generates PDFs when users complete the form.

## Features

- Embedded Typeform with custom styling
- Automatic PDF generation upon form completion
- Manual PDF generation button
- Responsive design
- Webhook support for real-time form data

## Setup Instructions

### 1. Install Dependencies

```bash
npm install
```

### 2. Run the Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) to view the application.

### 3. Configure Typeform Webhook (Optional)

For automatic PDF generation with real form data, you can set up a Typeform webhook:

1. Go to your Typeform dashboard
2. Select your form
3. Go to Settings > Integrations > Webhooks
4. Add a new webhook with the URL: `https://your-domain.com/api/webhook`
5. Select the "Form response" event
6. Save the webhook

### 4. Customize Your Form

Replace the form ID in the following files with your own Typeform ID:

- `src/app/page.js` (line 7)
- `src/components/TypeformWithPDF.js` (line 47)

## How It Works

### Current Implementation

The application currently provides two approaches:

1. **Manual PDF Generation**: After completing the form, users see a button to generate a PDF
2. **Webhook Integration**: When configured, the webhook automatically processes form submissions

### PDF Content

The generated PDF includes:
- Form title
- All question-answer pairs
- Timestamp of generation
- Professional formatting

### File Structure

```
src/
├── app/
│   ├── api/
│   │   └── webhook/
│   │       └── route.js          # API endpoint for PDF generation
│   ├── page.js                   # Main page component
│   └── layout.js                 # App layout
├── components/
│   └── TypeformWithPDF.js        # Typeform component with PDF functionality
└── ...
```

## API Endpoints

### POST /api/webhook

Handles form submissions and generates PDFs.

**Request Body:**
```json
{
  "event_type": "form_response",
  "form_response": {
    "answers": [...],
    "definition": {
      "fields": [...]
    }
  }
}
```

**Response:**
```json
{
  "success": true,
  "pdf": "data:application/pdf;base64,...",
  "formData": {...}
}
```

## Customization

### Modify PDF Template

Edit the PDF generation logic in `src/app/api/webhook/route.js`:

```javascript
// Add custom styling
pdf.setFontSize(20);
pdf.text('Your Custom Title', 20, 20);

// Add custom content
Object.entries(formData).forEach(([question, answer]) => {
  // Your custom formatting
});
```

### Add Custom Fields

To include additional data in the PDF:

```javascript
formData['Custom Field'] = 'Custom Value';
```

## Troubleshooting

### PDF Not Generating

1. Check browser console for errors
2. Verify the API endpoint is accessible
3. Ensure jsPDF is properly installed

### Form Not Loading

1. Verify your Typeform ID is correct
2. Check if the Typeform is published
3. Ensure the embed script is loading

### Webhook Issues

1. Verify the webhook URL is publicly accessible
2. Check Typeform webhook settings
3. Review server logs for errors

## Dependencies

- `next`: React framework
- `react`: UI library
- `jspdf`: PDF generation
- `@typeform/api-client`: Typeform API integration

## License

MIT License - feel free to use this project for your own applications.
