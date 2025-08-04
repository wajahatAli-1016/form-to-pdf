'use client';

import { useState, useEffect } from 'react';

export default function SimpleTypeformEmbed() {
  const [isFormCompleted, setIsFormCompleted] = useState(false);
  const [isGeneratingPDF, setIsGeneratingPDF] = useState(false);
  const [formData, setFormData] = useState({});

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
          
          // Try to extract form data from the message
          if (data.response && data.response.answers) {
            const extractedData = {};
            data.response.answers.forEach((answer, index) => {
              const questionTitle = `Question ${index + 1}`;
              let answerText = '';
              
              switch (answer.type) {
                case 'text':
                  answerText = answer.text;
                  break;
                case 'choice':
                  answerText = answer.choice?.label || answer.choice?.ref || '';
                  break;
                case 'choices':
                  answerText = answer.choices?.labels?.join(', ') || '';
                  break;
                case 'email':
                  answerText = answer.email;
                  break;
                case 'number':
                  answerText = answer.number?.toString() || '';
                  break;
                case 'phone_number':
                  answerText = answer.phone_number;
                  break;
                case 'url':
                  answerText = answer.url;
                  break;
                case 'date':
                  answerText = answer.date;
                  break;
                case 'file_upload':
                  answerText = answer.file_url || 'File uploaded';
                  break;
                default:
                  answerText = JSON.stringify(answer);
              }
              
              extractedData[questionTitle] = answerText;
            });
            setFormData(extractedData);
          }
        }
      }
    };

    window.addEventListener('message', handleMessage);

    // Set a timeout to show the button after a delay (for testing)
    const timeout = setTimeout(() => {
      console.log('Timeout reached - showing manual option');
      setIsFormCompleted(true);
    }, 30000); // 30 seconds

    return () => {
      window.removeEventListener('message', handleMessage);
      clearTimeout(timeout);
      if (script.parentNode) {
        script.parentNode.removeChild(script);
      }
    };
  }, []);

  const generatePDF = async () => {
    setIsGeneratingPDF(true);
    try {
      // Use the captured form data or create sample data
      const dataToSend = Object.keys(formData).length > 0 ? formData : {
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
            answers: Object.entries(dataToSend).map(([question, answer], index) => ({
              field: { ref: `field_${index}` },
              type: 'text',
              text: answer
            })),
            definition: {
              fields: Object.keys(dataToSend).map((question, index) => ({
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

  const addManualData = () => {
    const question = prompt('Enter question:');
    const answer = prompt('Enter answer:');
    if (question && answer) {
      setFormData(prev => ({ ...prev, [question]: answer }));
    }
  };

  return (
    <div>
      {/* Typeform Embed */}
      <div 
        data-tf-live="01K1T0JQ62M899AYCDKWM8HM39"
        style={{ width: '100%', height: '600px' }}
      ></div>
      
      {/* Manual data input section */}
      <div style={{ 
        textAlign: 'center', 
        marginTop: '10px',
        padding: '15px',
        backgroundColor: '#e3f2fd',
        borderRadius: '8px',
        border: '1px solid #2196f3'
      }}>
        <h4 style={{ color: '#1976d2', marginBottom: '10px' }}>📝 Manual Data Entry</h4>
        <p style={{ margin: '0 0 15px 0', fontSize: '14px', color: '#1976d2' }}>
          If automatic form detection doesn't work, you can manually add your form data:
        </p>
        <button 
          onClick={addManualData}
          style={{
            padding: '8px 16px',
            backgroundColor: '#2196f3',
            color: 'white',
            border: 'none',
            borderRadius: '4px',
            cursor: 'pointer',
            fontSize: '14px',
            marginRight: '10px'
          }}
        >
          ➕ Add Question & Answer
        </button>
        <button 
          onClick={() => setIsFormCompleted(true)}
          style={{
            padding: '8px 16px',
            backgroundColor: '#ff9800',
            color: 'white',
            border: 'none',
            borderRadius: '4px',
            cursor: 'pointer',
            fontSize: '14px'
          }}
        >
          🧪 Test PDF Generation
        </button>
        
        {Object.keys(formData).length > 0 && (
          <div style={{ marginTop: '15px', textAlign: 'left', maxWidth: '400px', margin: '15px auto' }}>
            <h5 style={{ color: '#1976d2' }}>Captured Data:</h5>
            {Object.entries(formData).map(([question, answer]) => (
              <div key={question} style={{ marginBottom: '5px', fontSize: '14px' }}>
                <strong>{question}:</strong> {answer}
              </div>
            ))}
          </div>
        )}
      </div>
      
      {/* PDF Generation Section */}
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
          
          {Object.keys(formData).length > 0 && (
            <div style={{ marginTop: '15px', textAlign: 'left', maxWidth: '400px', margin: '15px auto' }}>
              <h4 style={{ color: '#155724' }}>Data to be included in PDF:</h4>
              {Object.entries(formData).map(([question, answer]) => (
                <div key={question} style={{ marginBottom: '8px' }}>
                  <strong>{question}:</strong> {answer}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
} 