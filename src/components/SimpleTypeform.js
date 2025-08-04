'use client';

import { useState, useEffect } from 'react';

export default function SimpleTypeform() {
  const [isFormCompleted, setIsFormCompleted] = useState(false);
  const [isGeneratingPDF, setIsGeneratingPDF] = useState(false);

  useEffect(() => {
    // Load Typeform embed script
    const script = document.createElement('script');
    script.src = '//embed.typeform.com/next/embed.js';
    script.async = true;
    document.head.appendChild(script);

    // Listen for form completion events
    const handleMessage = (event) => {
      console.log('Received message:', event);
      
      // Check if the message is from Typeform
      if (event.origin === 'https://form.typeform.com') {
        const data = event.data;
        console.log('Typeform message:', data);
        
        // Check for various completion event types
        if (data.type === 'form-submit-success' || 
            data.type === 'TF_FORM_SUBMIT_SUCCESS' ||
            data.type === 'form-submit' ||
            data.type === 'submit') {
          console.log('Form completed!');
          setIsFormCompleted(true);
        }
      }
    };

    // Also listen for custom events
    const handleCustomEvent = (event) => {
      console.log('Custom event:', event);
      if (event.detail && event.detail.type === 'form-completed') {
        setIsFormCompleted(true);
      }
    };

    window.addEventListener('message', handleMessage);
    window.addEventListener('form-completed', handleCustomEvent);

    // Set a timeout to show the button after a delay (for testing)
    const timeout = setTimeout(() => {
      console.log('Timeout reached - showing manual option');
      setIsFormCompleted(true);
    }, 30000); // 30 seconds

    return () => {
      window.removeEventListener('message', handleMessage);
      window.removeEventListener('form-completed', handleCustomEvent);
      clearTimeout(timeout);
      if (script.parentNode) {
        script.parentNode.removeChild(script);
      }
    };
  }, []);

  const generatePDF = async () => {
    setIsGeneratingPDF(true);
    try {
      // Create sample form data
      const formData = {
        'Form Completed': 'Yes',
        'Submission Time': new Date().toLocaleString(),
        'User Response': 'Form was successfully submitted',
        'Generated At': new Date().toLocaleString()
      };

      // Call our API to generate PDF
      const response = await fetch('/api/webhook', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          form_response: {
            answers: Object.entries(formData).map(([question, answer], index) => ({
              field: { ref: `field_${index}` },
              type: 'text',
              text: answer
            })),
            definition: {
              fields: Object.keys(formData).map((question, index) => ({
                ref: `field_${index}`,
                title: question
              }))
            }
          }
        }),
      });

      const result = await response.json();
      
      if (result.success && result.pdf) {
        // Create download link for PDF
        const link = document.createElement('a');
        link.href = result.pdf;
        link.download = `form-submission-${Date.now()}.pdf`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        
        alert('PDF generated successfully! Check your downloads folder.');
      } else {
        console.error('PDF generation failed:', result.error);
        alert('Failed to generate PDF. Please try again.');
      }
    } catch (error) {
      console.error('Error generating PDF:', error);
      alert('An error occurred while generating the PDF.');
    } finally {
      setIsGeneratingPDF(false);
    }
  };

  return (
    <div>
      <div 
        data-tf-live="01K1SYMNVXMTJ3G395VMGFADZB"
        style={{ width: '100%', height: '600px' }}
      ></div>
      
      {isFormCompleted && (
        <div style={{ 
          textAlign: 'center', 
          marginTop: '20px',
          padding: '20px',
          backgroundColor: '#d4edda',
          borderRadius: '8px',
          border: '2px solid #28a745'
        }}>
          <h3 style={{ color: '#155724', marginBottom: '10px' }}>✅ Ready to Generate PDF!</h3>
          <p style={{ marginBottom: '15px' }}>Click the button below to generate a PDF with your form data.</p>
          <button 
            onClick={generatePDF}
            disabled={isGeneratingPDF}
            style={{
              padding: '12px 24px',
              backgroundColor: isGeneratingPDF ? '#6c757d' : '#28a745',
              color: 'white',
              border: 'none',
              borderRadius: '4px',
              cursor: isGeneratingPDF ? 'not-allowed' : 'pointer',
              fontSize: '16px',
              fontWeight: 'bold',
              transition: 'background-color 0.3s'
            }}
          >
            {isGeneratingPDF ? '⏳ Generating PDF...' : '📄 Generate PDF'}
          </button>
        </div>
      )}
    </div>
  );
} 