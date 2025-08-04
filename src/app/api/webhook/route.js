import { NextResponse } from 'next/server';
import jsPDF from 'jspdf';

export async function POST(request) {
  try {
    const body = await request.json();
    
    // Handle both webhook events and direct API calls
    let formData = {};
    let responses = [];
    let questions = [];
    
    if (body.event_type === 'form_response') {
      // This is a Typeform webhook event
      responses = body.form_response?.answers || [];
      questions = body.form_response?.definition?.fields || [];
    } else if (body.form_response) {
      // This is a direct API call from our component
      responses = body.form_response?.answers || [];
      questions = body.form_response?.definition?.fields || [];
    } else {
      // Try to extract data from a different format
      responses = body.answers || [];
      questions = body.fields || [];
    }
    
    // Create a mapping of question IDs to questions for easier lookup
    const questionMap = {};
    questions.forEach(q => {
      questionMap[q.ref] = q;
    });

    // Extract answers and create a readable format
    responses.forEach(response => {
      const question = questionMap[response.field?.ref] || { title: `Question ${response.field?.ref || 'Unknown'}` };
      let answer = '';
      
      switch (response.type) {
        case 'text':
          answer = response.text;
          break;
        case 'choice':
          answer = response.choice?.label || response.choice?.ref || '';
          break;
        case 'choices':
          answer = response.choices?.labels?.join(', ') || '';
          break;
        case 'email':
          answer = response.email;
          break;
        case 'number':
          answer = response.number?.toString() || '';
          break;
        case 'phone_number':
          answer = response.phone_number;
          break;
        case 'url':
          answer = response.url;
          break;
        case 'date':
          answer = response.date;
          break;
        case 'file_upload':
          answer = response.file_url || 'File uploaded';
          break;
        default:
          answer = JSON.stringify(response);
      }
      
      formData[question.title] = answer;
    });

    // If no form data was extracted, create a sample
    if (Object.keys(formData).length === 0) {
      formData = {
        'Full Name': 'Sample Name',
        'Email Address': 'sample@email.com',
        'Date of Birth': '1990-01-01',
        'Mobile Phone': '0300-1234567',
        'CNIC Number': '12345-1234567-1'
      };
    }

    // Generate PDF with admission form layout
    const pdf = new jsPDF();
    
    // Set up colors and styles
    const primaryColor = [0, 0, 0]; // Black for formal look
    const secondaryColor = [51, 51, 51]; // Dark gray
    const lightGray = [245, 245, 245]; // Light gray for backgrounds
    
    // Start content area
    let yPosition = 20;
    const pageWidth = 190;
    const margin = 10;
    const contentWidth = pageWidth - (2 * margin);
    
    // Part 1: Personal Information
    pdf.setFontSize(14);
    pdf.setFont(undefined, 'bold');
    pdf.text('Part 1 – Personal Information', margin, yPosition);
    yPosition += 10;
    
    // Personal information fields
    const personalFields = [
      { label: '1. Name of the Applicant:', value: formData['Full Name'] || '' },
      { label: '2. Father\'s/Guardian Name:', value: formData['Father\'s Name'] || '' },
      { label: '3. Mother\'s Name:', value: formData['Mother\'s Name'] || '' },
      { label: '4. Gender:', value: formData['Gender'] || '' },
      { label: '5. Nationality:', value: formData['Nationality'] || 'Pakistani' },
      { label: '6. Date of Birth:', value: formData['Date of Birth'] || '' },
      { label: '7. Province of Domicile:', value: formData['Province'] || '' },
      { label: '8. District of Domicile:', value: formData['District'] || '' },
      { label: '9. CNIC/B-Form No.:', value: formData['CNIC Number'] || '' },
      { label: '10. Mailing Address (Res.) in Pakistan only:', value: formData['Address'] || '' },
      { label: '11. Tel (Landline):', value: formData['Landline'] || '' },
      { label: '12. Cell:', value: formData['Mobile Phone'] || '' },
      { label: '13. E-mail:', value: formData['Email Address'] || '' }
    ];
    
    personalFields.forEach((field, index) => {
      // Check if we need a new page
      if (yPosition > 250) {
        pdf.addPage();
        yPosition = 20;
      }
      
      // Field label
      pdf.setFontSize(10);
      pdf.setFont(undefined, 'bold');
      pdf.text(field.label, margin, yPosition);
      
      // Field value with underline
      const labelWidth = pdf.getTextWidth(field.label);
      const valueX = margin + labelWidth + 5;
      const valueWidth = contentWidth - labelWidth - 5;
      
      pdf.setFont(undefined, 'normal');
      const valueLines = pdf.splitTextToSize(field.value || '_________________', valueWidth);
      pdf.text(valueLines, valueX, yPosition);
      
      // Draw underline for the value area
      pdf.setDrawColor(0, 0, 0);
      pdf.setLineWidth(0.5);
      const underlineY = yPosition + 2;
      const underlineHeight = Math.max((valueLines.length * 4), 4);
      pdf.line(valueX, underlineY, valueX + valueWidth, underlineY);
      
      yPosition += Math.max((valueLines.length * 4), 8);
    });
    
    // Footer section
    if (yPosition > 250) {
      pdf.addPage();
      yPosition = 20;
    }
    
    // Add signature and date
    pdf.setFontSize(10);
    pdf.setFont(undefined, 'normal');
    pdf.text('Dated:', margin, yPosition);
    pdf.line(margin + 15, yPosition + 2, margin + 60, yPosition + 2);
    
    pdf.text('Signature of Applicant:', margin + 100, yPosition);
    pdf.line(margin + 160, yPosition + 2, margin + 190, yPosition + 2);
    
    // Add generation timestamp
    pdf.setFontSize(8);
    pdf.setFont(undefined, 'italic');
    pdf.text(`Generated on: ${new Date().toLocaleDateString()} at ${new Date().toLocaleTimeString()}`, 105, yPosition + 15, { align: 'center' });
    
    // Convert to base64 for sending
    const pdfBase64 = pdf.output('datauristring');
    
    return NextResponse.json({ 
      success: true, 
      pdf: pdfBase64,
      formData: formData 
    });
    
  } catch (error) {
    console.error('Webhook error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}