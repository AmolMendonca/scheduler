import React, { useState, useEffect } from 'react';
import { Calendar, Users, Clock, Share2, Check, Plus, Copy } from 'lucide-react';

const MeetingPoll = () => {
  const [selectedSlots, setSelectedSlots] = useState(new Set());
  const [isSelecting, setIsSelecting] = useState(false);
  const [selectMode, setSelectMode] = useState('add');
  const [userName, setUserName] = useState('');
  const [isNameSet, setIsNameSet] = useState(false);
  const [poll, setPoll] = useState(null);
  const [participants, setParticipants] = useState({});
  const [availabilitySummary, setAvailabilitySummary] = useState({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState('');
  const [isCreatingPoll, setIsCreatingPoll] = useState(false);
  const [pollTitle, setPollTitle] = useState('Sunday Meeting Poll');
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [copySuccess, setCopySuccess] = useState(false);
  
  // Check if we're viewing an existing poll
  const pollId = window.location.pathname.split('/poll/')[1];
  const isViewingPoll = !!pollId;
  
  // Generate time slots from 9 AM to 5 PM
  const timeSlots = [];
  for (let hour = 9; hour < 17; hour++) {
    timeSlots.push(`${hour.toString().padStart(2, '0')}:00`);
    timeSlots.push(`${hour.toString().padStart(2, '0')}:30`);
  }

  useEffect(() => {
    if (isViewingPoll && pollId) {
      loadPoll();
      const interval = setInterval(loadParticipants, 5000);
      return () => clearInterval(interval);
    }
  }, [pollId]);

  const loadPoll = async () => {
    setLoading(true);
    try {
      const response = await fetch(`/api/poll/${pollId}`);
      if (!response.ok) {
        throw new Error('Poll not found');
      }
      const pollData = await response.json();
      setPoll(pollData);
      setPollTitle(pollData.title);
      setAvailabilitySummary(pollData.availabilitySummary || {});
      setParticipants(pollData.participants || {});
    } catch (err) {
      setError('Failed to load poll. Please check the URL.');
    } finally {
      setLoading(false);
    }
  };

  const loadParticipants = async () => {
    if (!pollId) return;
    
    try {
      const response = await fetch(`/api/poll/${pollId}`);
      if (response.ok) {
        const data = await response.json();
        setParticipants(data.participants || {});
        setAvailabilitySummary(data.availabilitySummary || {});
      }
    } catch (err) {
      console.error('Failed to load participants:', err);
    }
  };

  const createNewPoll = async () => {
    setIsCreatingPoll(true);
    setError(null);
    
    try {
      const response = await fetch('/api/create-poll', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          title: pollTitle,
          date: 'Sunday, September 7',
          timeSlots,
          createdBy: userName
        }),
      });

      if (!response.ok) {
        throw new Error(`Failed to create poll`);
      }

      const result = await response.json();
      
      // Redirect to the new poll URL
      window.location.href = `/poll/${result.pollId}`;
      
    } catch (err) {
      setError(`Failed to create poll: ${err.message}`);
    } finally {
      setIsCreatingPoll(false);
    }
  };

  const saveAvailability = async () => {
    if (!pollId || !userName.trim()) return;
    
    setLoading(true);
    setError(null);
    setSuccess('');
    
    try {
      const response = await fetch(`/api/poll/${pollId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          participantName: userName,
          selectedSlots: Array.from(selectedSlots)
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to save availability');
      }

      await loadParticipants();
      setSuccess(`Availability saved! You selected ${selectedSlots.size} time slots.`);
      
      // Clear success message after 3 seconds
      setTimeout(() => setSuccess(''), 3000);
      
    } catch (err) {
      setError('Failed to save availability. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const formatTime12Hour = (time24) => {
    const [hours, minutes] = time24.split(':');
    const hour12 = parseInt(hours) % 12 || 12;
    const ampm = parseInt(hours) >= 12 ? 'PM' : 'AM';
    return `${hour12}:${minutes}${ampm}`;
  };

  const getAvailabilityInfo = (timeSlot) => {
    const summary = availabilitySummary[timeSlot] || { count: 0, participants: [] };
    return summary;
  };

  const handleMouseDown = (timeSlot) => {
    setIsSelecting(true);
    const newSelected = new Set(selectedSlots);
    
    if (newSelected.has(timeSlot)) {
      newSelected.delete(timeSlot);
      setSelectMode('remove');
    } else {
      newSelected.add(timeSlot);
      setSelectMode('add');
    }
    setSelectedSlots(newSelected);
  };

  const handleMouseEnter = (timeSlot) => {
    if (isSelecting) {
      const newSelected = new Set(selectedSlots);
      if (selectMode === 'add') {
        newSelected.add(timeSlot);
      } else {
        newSelected.delete(timeSlot);
      }
      setSelectedSlots(newSelected);
    }
  };

  const handleMouseUp = () => {
    setIsSelecting(false);
  };

  const handleNameSubmit = () => {
    if (userName.trim()) {
      setIsNameSet(true);
      
      if (isViewingPoll && participants[userName]) {
        setSelectedSlots(new Set(participants[userName].selectedSlots));
      }
    }
  };

  const copyShareUrl = async () => {
    const url = window.location.href;
    try {
      await navigator.clipboard.writeText(url);
      setCopySuccess(true);
      setTimeout(() => setCopySuccess(false), 2000);
    } catch (err) {
      console.error('Failed to copy URL:', err);
    }
  };

  // Loading state for viewing poll
  if (loading && isViewingPoll && !poll) {
    return (
      <div style={{
        minHeight: '100vh',
        backgroundColor: '#1a1a1a',
        color: '#f9f7f4',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexDirection: 'column'
      }}>
        <Calendar size={32} style={{marginBottom: '1rem', opacity: 0.6}} />
        <p>Loading poll...</p>
      </div>
    );
  }

  // Error state for viewing poll
  if (error && isViewingPoll && !poll) {
    return (
      <div style={{
        minHeight: '100vh',
        backgroundColor: '#1a1a1a',
        color: '#f9f7f4',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexDirection: 'column',
        textAlign: 'center',
        padding: '2rem'
      }}>
        <Calendar size={32} style={{marginBottom: '1rem', color: '#dc2626'}} />
        <p style={{marginBottom: '1rem'}}>{error}</p>
        <button
          onClick={() => window.location.href = '/'}
          style={{
            padding: '0.75rem 1.5rem',
            borderRadius: '0.5rem',
            backgroundColor: '#f9f7f4',
            color: '#1a1a1a',
            fontSize: '0.875rem',
            fontWeight: '400'
          }}
        >
          Create New Poll
        </button>
      </div>
    );
  }

  // Name entry screen
  if (!isNameSet) {
    return (
      <div style={{
        minHeight: '100vh',
        backgroundColor: '#1a1a1a',
        color: '#f9f7f4',
        padding: '2rem'
      }}>
        <div style={{
          maxWidth: '400px',
          margin: '0 auto',
          paddingTop: '4rem'
        }}>
          <div style={{marginBottom: '3rem'}}>
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.75rem',
              marginBottom: '1.5rem'
            }}>
              <Calendar size={24} style={{color: '#f9f7f4'}} />
              <h1 style={{
                fontSize: '1.25rem',
                fontWeight: '400',
                color: '#f9f7f4'
              }}>
                {isViewingPoll ? pollTitle : 'Meeting Poll'}
              </h1>
            </div>
            <p style={{color: '#9ca3af', marginBottom: '1rem'}}>
              <span style={{fontStyle: 'italic'}}>
                {isViewingPoll ? 'Join the poll and share your availability.' : 'Create a new poll or join an existing one.'}
              </span>
            </p>
          </div>
          
          <div style={{marginBottom: '1.5rem'}}>
            <label style={{
              display: 'block',
              fontSize: '0.875rem',
              fontWeight: '400',
              marginBottom: '0.75rem',
              color: '#f9f7f4'
            }}>
              Your name
            </label>
            <input
              type="text"
              value={userName}
              onChange={(e) => setUserName(e.target.value)}
              placeholder="Enter your name"
              style={{
                width: '100%',
                padding: '0.75rem 1rem',
                borderRadius: '0.5rem',
                backgroundColor: '#2a2a2a',
                color: '#f9f7f4',
                border: '1px solid #3a3a3a',
                fontSize: '1rem'
              }}
              onKeyPress={(e) => e.key === 'Enter' && handleNameSubmit()}
            />
          </div>

          {!isViewingPoll && (
            <div style={{marginBottom: '1.5rem'}}>
              <button
                onClick={() => setShowCreateForm(!showCreateForm)}
                style={{
                  width: '100%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '0.5rem',
                  padding: '0.75rem',
                  borderRadius: '0.5rem',
                  backgroundColor: '#2a2a2a',
                  color: '#f9f7f4',
                  border: '1px solid #3a3a3a',
                  fontSize: '1rem',
                  fontWeight: '400',
                  marginBottom: '1rem'
                }}
              >
                <Plus size={16} />
                Create New Poll
              </button>
              
              {showCreateForm && (
                <div style={{marginBottom: '1rem'}}>
                  <label style={{
                    display: 'block',
                    fontSize: '0.875rem',
                    fontWeight: '400',
                    marginBottom: '0.5rem',
                    color: '#f9f7f4'
                  }}>
                    Poll title
                  </label>
                  <input
                    type="text"
                    value={pollTitle}
                    onChange={(e) => setPollTitle(e.target.value)}
                    placeholder="e.g., Sunday Meeting Poll"
                    style={{
                      width: '100%',
                      padding: '0.75rem 1rem',
                      borderRadius: '0.5rem',
                      backgroundColor: '#2a2a2a',
                      color: '#f9f7f4',
                      border: '1px solid #3a3a3a',
                      fontSize: '1rem'
                    }}
                  />
                </div>
              )}
            </div>
          )}
          
          <button
            onClick={isViewingPoll ? handleNameSubmit : () => showCreateForm ? createNewPoll() : handleNameSubmit()}
            disabled={isCreatingPoll || !userName.trim()}
            style={{
              width: '100%',
              padding: '0.75rem',
              borderRadius: '0.5rem',
              backgroundColor: '#f9f7f4',
              color: '#1a1a1a',
              fontSize: '1rem',
              fontWeight: '400',
              opacity: (isCreatingPoll || !userName.trim()) ? 0.5 : 1,
              cursor: (isCreatingPoll || !userName.trim()) ? 'not-allowed' : 'pointer'
            }}
          >
            {isCreatingPoll ? 'Creating...' : isViewingPoll ? 'Join Poll' : showCreateForm ? 'Create Poll' : 'Continue'}
          </button>

          {error && (
            <div style={{
              marginTop: '1rem',
              padding: '1rem',
              borderRadius: '0.5rem',
              backgroundColor: '#991b1b',
              color: '#fecaca',
              fontSize: '0.875rem'
            }}>
              {error}
            </div>
          )}
        </div>
      </div>
    );
  }

  const participantList = Object.values(participants);
  const totalParticipants = participantList.length;

  return (
    <div 
      style={{
        minHeight: '100vh',
        backgroundColor: '#1a1a1a',
        color: '#f9f7f4',
        padding: '2rem'
      }} 
      onMouseUp={handleMouseUp}
    >
      <div style={{maxWidth: '1024px', margin: '0 auto'}}>
        {/* Header */}
        <div style={{marginBottom: '3rem'}}>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: '1.5rem'
          }}>
            <div style={{display: 'flex', alignItems: 'center', gap: '0.75rem'}}>
              <Calendar size={24} style={{color: '#f9f7f4'}} />
              <h1 style={{
                fontSize: '1.25rem',
                fontWeight: '400',
                color: '#f9f7f4'
              }}>
                {pollTitle}
              </h1>
            </div>
            <button
              onClick={copyShareUrl}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                padding: '0.5rem 1rem',
                borderRadius: '0.5rem',
                backgroundColor: '#2a2a2a',
                color: '#f9f7f4',
                fontSize: '0.875rem'
              }}
            >
              {copySuccess ? <Check size={16} /> : <Copy size={16} />}
              {copySuccess ? 'Copied!' : 'Share'}
            </button>
          </div>
          
          <p style={{color: '#9ca3af', marginBottom: '1rem'}}>
            <span style={{fontStyle: 'italic'}}>Click and drag to select your availability.</span> Real-time collaboration with your team.
          </p>
          
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '1.5rem',
            fontSize: '0.875rem',
            color: '#6b7280'
          }}>
            <div style={{display: 'flex', alignItems: 'center', gap: '0.5rem'}}>
              <Users size={16} />
              <span>{totalParticipants} participant{totalParticipants !== 1 ? 's' : ''}</span>
            </div>
            <div style={{display: 'flex', alignItems: 'center', gap: '0.5rem'}}>
              <Clock size={16} />
              <span>30-minute slots</span>
            </div>
          </div>
        </div>

        {/* Messages */}
        {error && (
          <div style={{
            marginBottom: '1.5rem',
            padding: '1rem',
            borderRadius: '0.5rem',
            backgroundColor: '#991b1b',
            color: '#fecaca'
          }}>
            {error}
          </div>
        )}

        {success && (
          <div style={{
            marginBottom: '1.5rem',
            padding: '1rem',
            borderRadius: '0.5rem',
            backgroundColor: '#15803d',
            color: '#bbf7d0',
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem'
          }}>
            <Check size={16} />
            {success}
          </div>
        )}

        {/* Participants */}
        <div style={{marginBottom: '2rem'}}>
          <h2 style={{
            fontSize: '0.875rem',
            fontWeight: '400',
            marginBottom: '1rem',
            color: '#6b7280'
          }}>
            Participants
          </h2>
          <div style={{display: 'flex', flexWrap: 'wrap', gap: '0.75rem'}}>
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              padding: '0.5rem 0.75rem',
              borderRadius: '0.5rem',
              backgroundColor: '#2a2a2a'
            }}>
              <div style={{
                width: '8px',
                height: '8px',
                borderRadius: '50%',
                backgroundColor: '#f9f7f4'
              }}></div>
              <span style={{
                fontSize: '0.875rem',
                color: '#f9f7f4',
                fontStyle: 'italic'
              }}>
                {userName}
              </span>
            </div>
            {participantList.filter(p => p.name !== userName).map((participant) => (
              <div key={participant.name} style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                padding: '0.5rem 0.75rem',
                borderRadius: '0.5rem',
                backgroundColor: '#2a2a2a'
              }}>
                <div style={{
                  width: '8px',
                  height: '8px',
                  borderRadius: '50%',
                  backgroundColor: '#22c55e'
                }}></div>
                <span style={{fontSize: '0.875rem', color: '#9ca3af'}}>
                  {participant.name}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Calendar */}
        <div style={{marginBottom: '2rem'}}>
          <h2 style={{
            fontSize: '1.125rem',
            fontWeight: '400',
            color: '#f9f7f4',
            marginBottom: '1.5rem'
          }}>
            Sunday, September 7
          </h2>

          {/* Time Slots Grid */}
          <div style={{display: 'flex', flexDirection: 'column', gap: '4px'}}>
            {timeSlots.map((timeSlot) => {
              const { count, participants: availableParticipants } = getAvailabilityInfo(timeSlot);
              const isSelected = selectedSlots.has(timeSlot);
              
              let bgColor = '#2a2a2a';
              let textColor = '#9ca3af';
              let borderColor = '#3a3a3a';
              
              if (count > 0) {
                if (count === totalParticipants) {
                  bgColor = '#166534'; // Dark green
                  textColor = '#bbf7d0'; // Light green text
                  borderColor = '#15803d';
                } else if (count > totalParticipants / 2) {
                  bgColor = '#15803d'; // Medium green
                  textColor = '#dcfce7'; // Very light green text
                  borderColor = '#16a34a';
                } else {
                  bgColor = '#22543d'; // Darker green
                  textColor = '#a7f3d0'; // Light green text
                  borderColor = '#16a34a';
                }
              }

              return (
                <div
                  key={timeSlot}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '1rem',
                    borderRadius: '0.5rem',
                    border: `2px solid ${isSelected ? '#f9f7f4' : borderColor}`,
                    backgroundColor: isSelected ? '#f9f7f4' : bgColor,
                    color: isSelected ? '#1a1a1a' : textColor,
                    cursor: 'pointer',
                    userSelect: 'none',
                    transition: 'all 0.15s ease'
                  }}
                  onMouseDown={() => handleMouseDown(timeSlot)}
                  onMouseEnter={() => handleMouseEnter(timeSlot)}
                >
                  <div style={{display: 'flex', alignItems: 'center', gap: '1rem'}}>
                    <div style={{
                      width: '4rem',
                      fontSize: '0.875rem',
                      fontFamily: 'monospace'
                    }}>
                      {formatTime12Hour(timeSlot)}
                    </div>
                    
                    {count > 0 && (
                      <div style={{display: 'flex', alignItems: 'center', gap: '0.5rem'}}>
                        <div style={{fontSize: '0.75rem', opacity: 0.75}}>
                          {count}/{totalParticipants} available
                        </div>
                        {availableParticipants.length > 0 && availableParticipants.length <= 3 && (
                          <div style={{fontSize: '0.75rem', opacity: 0.6}}>
                            ({availableParticipants.join(', ')})
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                  
                  {isSelected && (
                    <Check size={16} style={{color: '#1a1a1a'}} />
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Legend */}
        <div style={{marginBottom: '2rem'}}>
          <h3 style={{
            fontSize: '0.875rem',
            fontWeight: '400',
            marginBottom: '0.75rem',
            color: '#6b7280'
          }}>
            Legend
          </h3>
          <div style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: '1rem',
            fontSize: '0.75rem'
          }}>
            <div style={{display: 'flex', alignItems: 'center', gap: '0.5rem'}}>
              <div style={{
                width: '12px',
                height: '12px',
                borderRadius: '2px',
                backgroundColor: '#166534',
                border: '1px solid #15803d'
              }}></div>
              <span style={{color: '#9ca3af'}}>Everyone available</span>
            </div>
            <div style={{display: 'flex', alignItems: 'center', gap: '0.5rem'}}>
              <div style={{
                width: '12px',
                height: '12px',
                borderRadius: '2px',
                backgroundColor: '#15803d',
                border: '1px solid #16a34a'
              }}></div>
              <span style={{color: '#9ca3af'}}>Most available</span>
            </div>
            <div style={{display: 'flex', alignItems: 'center', gap: '0.5rem'}}>
              <div style={{
                width: '12px',
                height: '12px',
                borderRadius: '2px',
                backgroundColor: '#22543d',
                border: '1px solid #16a34a'
              }}></div>
              <span style={{color: '#9ca3af'}}>Some available</span>
            </div>
            <div style={{display: 'flex', alignItems: 'center', gap: '0.5rem'}}>
              <div style={{
                width: '12px',
                height: '12px',
                borderRadius: '2px',
                backgroundColor: '#2a2a2a',
                border: '1px solid #3a3a3a'
              }}></div>
              <span style={{color: '#9ca3af'}}>None available</span>
            </div>
          </div>
        </div>

        {/* Save Button */}
        <div style={{display: 'flex', justifyContent: 'center'}}>
          <button 
            onClick={saveAvailability}
            disabled={loading}
            style={{
              padding: '0.75rem 2rem',
              borderRadius: '0.5rem',
              backgroundColor: '#f9f7f4',
              color: '#1a1a1a',
              fontSize: '1rem',
              fontWeight: '400',
              opacity: loading ? 0.5 : 1,
              cursor: loading ? 'not-allowed' : 'pointer'
            }}
          >
            {loading ? 'Saving...' : `Save Availability ${selectedSlots.size > 0 ? `(${selectedSlots.size} slots)` : ''}`}
          </button>
        </div>

        {/* Footer */}
        <div style={{
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          color: '#6b7280',
          fontSize: '0.875rem',
          paddingTop: '4rem'
        }}>
          <p style={{fontStyle: 'italic'}}>Everything happens for a reason</p>
        </div>
      </div>
    </div>
  );
};

export default MeetingPoll;
