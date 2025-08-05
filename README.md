# PDF Form Generator

A Next.js application that allows users to upload PDF forms and automatically detect form fields, then fill them out digitally.

## Features

- Upload PDF files and automatically detect form fields
- Support for existing PDF form fields (text fields, checkboxes, radio buttons, dropdowns)
- Intelligent form field generation for PDFs without existing form fields
- Digital form filling interface
- Generate filled PDFs for download

## Getting Started

### Prerequisites

- Node.js 18+ 
- npm or yarn

### Installation

1. Clone the repository
2. Install dependencies:
   ```bash
   npm install
   ```

3. Start the development server:
   ```bash
   npm run dev
   ```

4. Open [http://localhost:3000](http://localhost:3000) in your browser

## Testing the Application

### Testing PDF Form Field Detection

1. **Upload a PDF with existing form fields:**
   - Use a PDF that has fillable form fields (text boxes, checkboxes, etc.)
   - The app should detect these fields automatically

2. **Upload a PDF without form fields:**
   - Use a regular PDF document
   - The app will analyze the PDF and create intelligent form fields based on common patterns

3. **Test with different PDF types:**
   - Simple forms (1 page, small file size)
   - Complex forms (multiple pages, large file size)
   - Forms with various field types

### Debug Information

The application includes debug information on the upload page that shows:
- API connection status
- PDF processing status
- Number of form fields detected
- Current step in the process

### Common Issues and Solutions

1. **"Failed to process PDF" error:**
   - Check if the PDF file is corrupted
   - Ensure the PDF is not password protected
   - Verify the file size is under 10MB

2. **No form fields detected:**
   - The PDF may not have existing form fields
   - The app will create intelligent form fields based on PDF analysis
   - Check the console for detailed processing information

3. **API connection issues:**
   - Use the "Test API Connection" button to verify API functionality
   - Check that the development server is running on port 3000

## API Endpoints

- `POST /api/upload-pdf` - Upload and analyze PDF for form fields
- `POST /api/fill-pdf` - Fill PDF with form data
- `GET /api/test` - Test API connectivity

## Technical Details

- **Frontend:** Next.js 15 with React 19
- **PDF Processing:** pdf-lib for PDF manipulation
- **Form Field Detection:** Automatic detection of existing PDF form fields
- **Intelligent Field Generation:** Analysis-based form field creation for PDFs without existing fields

## Troubleshooting

If you're experiencing issues with form field detection:

1. Check the browser console for error messages
2. Verify the PDF file is valid and not corrupted
3. Try with different PDF files to isolate the issue
4. Use the debug information on the upload page
5. Check the server logs for detailed error information

## Development

To run in development mode with detailed logging:

```bash
npm run dev
```

The application will provide detailed console output for debugging PDF processing and form field detection.
