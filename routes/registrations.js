const express = require('express');
const router = express.Router();
const Event = require('../models/Event');
const Registration = require('../models/Registration');
const { protect } = require('../middleware/auth');

router.post('/:eventId', protect, async (req, res) => {
    try {
        const event = await Event.findById(req.params.eventId);

        if (!event) {
            return res.status(404).json({
                success: false,
                message: 'Event not found'
            });
        }

        if (event.status !== 'approved') {
            return res.status(400).json({
                success: false,
                message: 'Cannot register for an unapproved event'
            });
        }

        if (event.registeredCount >= event.capacity) {
            return res.status(400).json({
                success: false,
                message: 'Event is at full capacity'
            });
        }

        const existingRegistration = await Registration.findOne({
            user: req.user.id,
            event: req.params.eventId
        });

        if (existingRegistration) {
            if (existingRegistration.status === 'registered') {
                return res.status(400).json({
                    success: false,
                    message: 'You are already registered for this event'
                });
            }

            existingRegistration.status = 'registered';
            existingRegistration.registeredAt = Date.now();
            existingRegistration.cancelledAt = undefined;
            await existingRegistration.save();

            event.registeredCount += 1;
            await event.save();

            return res.status(200).json({
                success: true,
                message: 'Successfully re-registered for the event',
                registration: existingRegistration
            });
        }

        const registration = await Registration.create({
            user: req.user.id,
            event: req.params.eventId
        });

        event.registeredCount += 1;
        await event.save();

        res.status(201).json({
            success: true,
            message: 'Successfully registered for the event',
            registration
        });
    } catch (error) {
        console.error(error);
        if (error.kind === 'ObjectId') {
            return res.status(404).json({
                success: false,
                message: 'Event not found'
            });
        }
        res.status(500).json({
            success: false,
            message: 'Server error'
        });
    }
});

router.delete('/:eventId', protect, async (req, res) => {
    try {
        const registration = await Registration.findOne({
            user: req.user.id,
            event: req.params.eventId,
            status: 'registered'
        });

        if (!registration) {
            return res.status(404).json({
                success: false,
                message: 'Registration not found or already cancelled'
            });
        }

        registration.status = 'cancelled';
        registration.cancelledAt = Date.now();
        await registration.save();

        await Event.findByIdAndUpdate(req.params.eventId, {
            $inc: { registeredCount: -1 }
        });

        res.status(200).json({
            success: true,
            message: 'Registration cancelled successfully'
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({
            success: false,
            message: 'Server error'
        });
    }
});

router.get('/my', protect, async (req, res) => {
    try {
        const registrations = await Registration.find({
            user: req.user.id,
            status: 'registered'
        }).populate({
            path: 'event',
            select: 'title description date time location status'
        }).sort({ registeredAt: -1 });

        res.status(200).json({
            success: true,
            count: registrations.length,
            registrations
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({
            success: false,
            message: 'Server error'
        });
    }
});

router.get('/event/:eventId', protect, async (req, res) => {
    try {
        const event = await Event.findById(req.params.eventId);

        if (!event) {
            return res.status(404).json({
                success: false,
                message: 'Event not found'
            });
        }

        if (event.createdBy.toString() !== req.user.id && req.user.role !== 'admin') {
            return res.status(403).json({
                success: false,
                message: 'Not authorized to view registrations for this event'
            });
        }

        const registrations = await Registration.find({
            event: req.params.eventId,
            status: 'registered'
        }).populate({
            path: 'user',
            select: 'name email'
        }).sort({ registeredAt: 1 });

        res.status(200).json({
            success: true,
            count: registrations.length,
            event: {
                title: event.title,
                capacity: event.capacity,
                registeredCount: event.registeredCount
            },
            registrations
        });
    } catch (error) {
        console.error(error);
        if (error.kind === 'ObjectId') {
            return res.status(404).json({
                success: false,
                message: 'Event not found'
            });
        }
        res.status(500).json({
            success: false,
            message: 'Server error'
        });
    }
});

module.exports = router;
