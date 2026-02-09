const mongoose = require('mongoose');

const EventSchema = new mongoose.Schema({
    title: {
        type: String,
        required: [true, 'Please provide an event title'],
        trim: true,
        maxlength: [100, 'Title cannot be more than 100 characters']
    },
    description: {
        type: String,
        required: [true, 'Please provide an event description'],
        maxlength: [2000, 'Description cannot be more than 2000 characters']
    },
    date: {
        type: Date,
        required: [true, 'Please provide an event date']
    },
    time: {
        type: String,
        required: [true, 'Please provide an event time'],
        trim: true
    },
    location: {
        type: String,
        required: [true, 'Please provide an event location'],
        trim: true,
        maxlength: [200, 'Location cannot be more than 200 characters']
    },
    capacity: {
        type: Number,
        required: [true, 'Please provide event capacity'],
        min: [1, 'Capacity must be at least 1']
    },
    registeredCount: {
        type: Number,
        default: 0
    },
    status: {
        type: String,
        enum: ['pending', 'approved', 'rejected'],
        default: 'pending'
    },
    createdBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    createdAt: {
        type: Date,
        default: Date.now
    }
});

EventSchema.virtual('isFull').get(function () {
    return this.registeredCount >= this.capacity;
});

EventSchema.virtual('availableSpots').get(function () {
    return this.capacity - this.registeredCount;
});

EventSchema.set('toJSON', { virtuals: true });
EventSchema.set('toObject', { virtuals: true });

EventSchema.index({ date: 1, location: 1, status: 1 });

module.exports = mongoose.model('Event', EventSchema);
