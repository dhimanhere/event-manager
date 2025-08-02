let events = JSON.parse(localStorage.getItem('events')) || [];
let currentSpeakers = [];
let reminders = JSON.parse(localStorage.getItem('reminders')) || [];

// Tab functionality
function showTab(tabName) {
    // Hide all tabs
    document.querySelectorAll('.tab-content').forEach(tab => {
        tab.classList.add('hidden');
    });

    // Remove active class from all buttons
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.classList.remove('active');
    });

    // Show selected tab and mark button as active
    document.getElementById(tabName).classList.remove('hidden');

    // Find and activate the correct tab button
    document.querySelectorAll('.tab-btn').forEach(btn => {
        if (btn.getAttribute('onclick') && btn.getAttribute('onclick').includes(tabName)) {
            btn.classList.add('active');
        }
    });

    if (tabName === 'manage-events') {
        displayEvents();
    } else if (tabName === 'upcoming-events') {
        displayUpcomingEvents();
    }
}

// Speaker management
function addSpeaker() {
    const name = document.getElementById('speaker-name').value.trim();
    const twitter = document.getElementById('speaker-twitter').value.trim();
    const linkedin = document.getElementById('speaker-linkedin').value.trim();
    const website = document.getElementById('speaker-website').value.trim();

    if (!name) {
        showNotification('Please enter speaker name', 'error');
        return;
    }

    const speaker = {
        id: Date.now(),
        name,
        social: {
            twitter: twitter || '',
            linkedin: linkedin || '',
            website: website || ''
        }
    };

    currentSpeakers.push(speaker);
    updateSpeakersPreview();
    clearSpeakerInputs();
}

function removeSpeaker(speakerId) {
    currentSpeakers = currentSpeakers.filter(speaker => speaker.id !== speakerId);
    updateSpeakersPreview();
}

function updateSpeakersPreview() {
    const preview = document.getElementById('speakers-preview');
    if (!preview) return;
    
    if (currentSpeakers.length === 0) {
        preview.innerHTML = '<p style="color: #7f8c8d; font-style: italic;">No speakers added yet</p>';
        return;
    }

    preview.innerHTML = currentSpeakers.map(speaker => `
        <span class="speaker-tag">
            ${speaker.name}
            <button class="remove-speaker" onclick="removeSpeaker(${speaker.id})" title="Remove speaker">×</button>
        </span>
    `).join('');
}

function clearSpeakerInputs() {
    const fields = ['speaker-name', 'speaker-twitter', 'speaker-linkedin', 'speaker-website'];
    fields.forEach(fieldId => {
        const field = document.getElementById(fieldId);
        if (field) field.value = '';
    });
}

// Event management
function initializeEventForm() {
    const eventForm = document.getElementById('event-form');
    if (!eventForm) return;
    
    eventForm.addEventListener('submit', function(e) {
        e.preventDefault();

        const title = document.getElementById('event-title').value.trim();
        const date = document.getElementById('event-date').value;
        const manager = document.getElementById('event-manager').value.trim();
        const location = document.getElementById('event-location').value.trim();
        const description = document.getElementById('event-description').value.trim();

        if (!title || !date || !manager) {
            showNotification('Please fill in all required fields', 'error');
            return;
        }

        const event = {
            id: Date.now(),
            title,
            date,
            manager,
            location,
            description,
            speakers: [...currentSpeakers],
            createdAt: new Date().toISOString()
        };

        events.push(event);
        saveEvents();

        // Reset form
        this.reset();
        currentSpeakers = [];
        updateSpeakersPreview();

        showNotification('Event created successfully!');
    });
}

function deleteEvent(eventId) {
    if (confirm('Are you sure you want to delete this event?')) {
        // Remove event from events array
        events = events.filter(event => event.id !== eventId);
        
        // Remove any associated reminders
        const initialReminderCount = reminders.length;
        reminders = reminders.filter(reminder => reminder.eventId !== eventId);
        
        // Save both events and reminders if changes occurred
        saveEvents();
        if (reminders.length !== initialReminderCount) {
            saveReminders();
        }
        
        // Update UI
        displayEvents();
        displayUpcomingEvents();
        showNotification('Event deleted successfully!');
    }
}

function editEvent(eventId) {
    const event = events.find(e => e.id === eventId);
    if (!event) return;

    // Switch to add event tab
    showTab('add-event');
    const addEventBtn = document.querySelector('[onclick*="add-event"]');
    if (addEventBtn) addEventBtn.classList.add('active');

    // Populate form with event data
    const fields = {
        'event-title': event.title,
        'event-date': event.date,
        'event-manager': event.manager,
        'event-location': event.location || '',
        'event-description': event.description || ''
    };

    Object.entries(fields).forEach(([id, value]) => {
        const field = document.getElementById(id);
        if (field) field.value = value;
    });

    // Set speakers
    currentSpeakers = [...event.speakers];
    updateSpeakersPreview();

    // Remove the event from the list (it will be re-added when form is submitted)
    events = events.filter(e => e.id !== eventId);
    saveEvents();
}

function displayEvents() {
    const eventsList = document.getElementById('events-list');
    if (!eventsList) return;

    if (events.length === 0) {
        eventsList.innerHTML = '<p style="color: #7f8c8d; font-style: italic; text-align: center;">No events created yet</p>';
        return;
    }

    eventsList.innerHTML = events.map(event => {
        const eventDate = new Date(event.date);
        return `
            <div class="event-card">
                <div class="event-header">
                    <h3>${event.title}</h3>
                    <div class="event-actions">
                        <button class="btn" onclick="editEvent(${event.id})">Edit</button>
                        <button class="btn btn-danger" onclick="deleteEvent(${event.id})">Delete</button>
                    </div>
                </div>
                <div class="event-details">
                    <p><strong>Date:</strong> ${eventDate.toLocaleDateString()} at ${eventDate.toLocaleTimeString()}</p>
                    <p><strong>Manager:</strong> ${event.manager}</p>
                    ${event.location ? `<p><strong>Location:</strong> ${event.location}</p>` : ''}
                    ${event.description ? `<p><strong>Description:</strong> ${event.description}</p>` : ''}
                    ${event.speakers.length > 0 ? `
                        <p><strong>Speakers:</strong> ${event.speakers.map(s => s.name).join(', ')}</p>
                    ` : ''}
                </div>
            </div>
        `;
    }).join('');
}

function displayUpcomingEvents() {
    const upcomingEventsList = document.getElementById('upcoming-events-list');
    if (!upcomingEventsList) return;

    const now = new Date();
    const upcomingEvents = events
        .filter(event => new Date(event.date) > now)
        .sort((a, b) => new Date(a.date) - new Date(b.date));

    if (upcomingEvents.length === 0) {
        upcomingEventsList.innerHTML = '<p style="color: #7f8c8d; font-style: italic; text-align: center;">No upcoming events</p>';
        return;
    }

    upcomingEventsList.innerHTML = upcomingEvents.map(event => {
        const eventDate = new Date(event.date);
        const hasReminder = reminders.some(r => r.eventId === event.id);
        const timeUntil = getTimeUntilEvent(eventDate);
        const status = getEventStatus(eventDate);

        return `
            <div class="upcoming-event-card">
                <div class="event-quick-actions">
                    <button class="quick-action-btn" onclick="editEvent(${event.id})" title="Edit Event">✏️</button>
                    <button class="quick-action-btn" onclick="toggleReminder(${event.id})" title="${hasReminder ? 'Remove Reminder' : 'Set Reminder'}">${hasReminder ? '🔕' : '⏰'}</button>
                </div>

                <div class="event-status ${status.class}">${status.text}</div>

                <div class="event-header">
                    <div>
                        <div class="event-title">${event.title}</div>
                        <div class="event-date">
                            📅 ${eventDate.toLocaleDateString()} at ${eventDate.toLocaleTimeString()}
                            ${event.location ? `<br>📍 ${event.location}` : ''}
                        </div>
                    </div>
                    <div class="event-manager">👤 ${event.manager}</div>
                </div>

                <div class="countdown-timer">
                    <div class="time-remaining">${timeUntil.text}</div>
                    <div class="countdown-label">Time Remaining</div>
                </div>

                ${event.description ? `<div class="event-description">${event.description}</div>` : ''}

                ${event.speakers.length > 0 ? `
                    <div class="speakers-section">
                        <div class="speakers-title">🎤 Speakers (${event.speakers.length})</div>
                        <div class="speakers-list">
                            ${event.speakers.map(speaker => `
                                <div class="speaker-card">
                                    <div class="speaker-name">${speaker.name}</div>
                                    <div class="speaker-social">
                                        ${speaker.social.twitter ? `<a href="${speaker.social.twitter}" target="_blank" class="social-link">Twitter</a>` : ''}
                                        ${speaker.social.linkedin ? `<a href="${speaker.social.linkedin}" target="_blank" class="social-link">LinkedIn</a>` : ''}
                                        ${speaker.social.website ? `<a href="${speaker.social.website}" target="_blank" class="social-link">Website</a>` : ''}
                                    </div>
                                </div>
                            `).join('')}
                        </div>
                    </div>
                ` : ''}

                ${hasReminder ? `
                    <div class="reminder-section reminder-active">
                        ⏰ Reminder set for 24 hours before the event
                    </div>
                ` : ''}

                <div class="event-actions">
                    <button class="btn" onclick="editEvent(${event.id})">Edit Event</button>
                    <button class="btn btn-danger" onclick="deleteEvent(${event.id})">Delete Event</button>
                    <button class="btn ${hasReminder ? 'btn-warning' : ''}" onclick="toggleReminder(${event.id})">
                        ${hasReminder ? 'Remove Reminder' : 'Set Reminder'}
                    </button>
                </div>
            </div>
        `;
    }).join('');
}

function getTimeUntilEvent(eventDate) {
    const now = new Date();
    const diff = eventDate - now;

    if (diff <= 0) {
        return { text: 'Event has started!', class: 'event-started' };
    }

    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));

    if (days > 0) {
        return { text: `${days} day${days > 1 ? 's' : ''} ${hours} hour${hours > 1 ? 's' : ''}` };
    } else if (hours > 0) {
        return { text: `${hours} hour${hours > 1 ? 's' : ''} ${minutes} minute${minutes > 1 ? 's' : ''}` };
    } else {
        return { text: `${minutes} minute${minutes > 1 ? 's' : ''}` };
    }
}

function getEventStatus(eventDate) {
    const now = new Date();
    const today = new Date();
    today.setHours(23, 59, 59, 999);

    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const nextWeek = new Date(today);
    nextWeek.setDate(nextWeek.getDate() + 7);

    if (eventDate <= today) {
        return { text: 'Today', class: 'status-today' };
    } else if (eventDate <= tomorrow) {
        return { text: 'Tomorrow', class: 'status-tomorrow' };
    } else if (eventDate <= nextWeek) {
        return { text: 'This Week', class: 'status-this-week' };
    } else {
        return { text: 'Upcoming', class: 'status-upcoming' };
    }
}

function toggleReminder(eventId) {
    const event = events.find(e => e.id === eventId);
    if (!event) return;

    const existingReminderIndex = reminders.findIndex(r => r.eventId === eventId);
    
    if (existingReminderIndex !== -1) {
        // Remove existing reminder
        reminders.splice(existingReminderIndex, 1);
        showNotification('Reminder removed');
    } else {
        // Add new reminder
        const eventDate = new Date(event.date);
        const reminderTime = new Date(eventDate.getTime() - (24 * 60 * 60 * 1000)); // 24 hours before
        
        const reminder = {
            id: Date.now(),
            eventId,
            eventTitle: event.title,
            reminderTime: reminderTime.toISOString(),
            notified: false
        };
        
        reminders.push(reminder);
        showNotification('Reminder set for 24 hours before the event');
    }
    
    saveReminders();
    displayUpcomingEvents();
}

// Utility functions
function saveEvents() {
    localStorage.setItem('events', JSON.stringify(events));
}

function saveReminders() {
    localStorage.setItem('reminders', JSON.stringify(reminders));
}

function showNotification(message, type = 'success') {
    const notification = document.getElementById('notification');
    if (!notification) {
        console.log(`Notification: ${message} (${type})`);
        return;
    }
    
    notification.textContent = message;
    notification.className = `notification ${type}`;
    notification.classList.add('show');

    setTimeout(() => {
        notification.classList.remove('show');
    }, 3000);
}

// Check for reminders periodically
function checkReminders() {
    const now = new Date();

    reminders.forEach(reminder => {
        if (!reminder.notified && new Date(reminder.reminderTime) <= now) {
            showNotification(`Reminder: "${reminder.eventTitle}" is tomorrow!`);
            reminder.notified = true;
        }
    });

    saveReminders();
}

// Initialize
document.addEventListener('DOMContentLoaded', function() {
    // Initialize form event listener
    initializeEventForm();
    
    // Initialize display
    updateSpeakersPreview();
    displayEvents();
    displayUpcomingEvents();

    // Check reminders every minute
    setInterval(checkReminders, 60000);

    // Update upcoming events every minute to keep countdowns current
    setInterval(displayUpcomingEvents, 60000);

    // Set minimum date to today
    const eventDateField = document.getElementById('event-date');
    if (eventDateField) {
        const today = new Date();
        today.setMinutes(today.getMinutes() - today.getTimezoneOffset());
        eventDateField.min = today.toISOString().slice(0, 16);
    }
});

// Handle tab clicks properly
document.addEventListener('DOMContentLoaded', function() {
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.addEventListener('click', function() {
            const onclickAttr = this.getAttribute('onclick');
            if (onclickAttr) {
                const match = onclickAttr.match(/'([^']+)'/);
                if (match) {
                    const tabName = match[1];
                    showTab(tabName);
                }
            }
        });
    });
});