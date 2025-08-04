import { NextResponse } from 'next/server';

// In-memory storage for form submissions (in production, use a database)
let formSubmissions = new Map();

export async function POST(request) {
  try {
    const body = await request.json();
    
    // Verify this is a form submission event
    if (body.event_type !== 'form_response') {
      return NextResponse.json({ message: 'Not a form submission' }, { status: 200 });
    }

    const formResponse = body.form_response;
    const responseId = formResponse.response_id;
    
    // Extract and store the form data
    const formData = {};
    const responses = formResponse.answers || [];
    const questions = formResponse.definition?.fields || [];
    
    // Create a mapping of question IDs to questions
    const questionMap = {};
    questions.forEach(q => {
      questionMap[q.ref] = q;
    });

    // Extract answers
    responses.forEach(response => {
      const question = questionMap[response.field?.ref];
      if (question) {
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
      }
    });

    // Store the form data with timestamp
    formSubmissions.set(responseId, {
      data: formData,
      timestamp: new Date().toISOString(),
      responseId: responseId
    });

    console.log('Form submission stored:', responseId, formData);
    
    return NextResponse.json({ 
      success: true, 
      message: 'Form submission stored',
      responseId: responseId
    });
    
  } catch (error) {
    console.error('Webhook error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// GET endpoint to retrieve stored form data
export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const responseId = searchParams.get('responseId');
  
  if (responseId && formSubmissions.has(responseId)) {
    const submission = formSubmissions.get(responseId);
    return NextResponse.json({
      success: true,
      data: submission.data,
      timestamp: submission.timestamp
    });
  }
  
  // Return all submissions if no specific ID
  const allSubmissions = Array.from(formSubmissions.entries()).map(([id, submission]) => ({
    responseId: id,
    data: submission.data,
    timestamp: submission.timestamp
  }));
  
  return NextResponse.json({
    success: true,
    submissions: allSubmissions
  });
} 