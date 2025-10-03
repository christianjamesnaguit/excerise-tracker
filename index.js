const express = require('express')
const app = express()
const cors = require('cors')
const mongoose = require('mongoose')
require('dotenv').config()

mongoose.connect(process.env.MONGO_URI, { useNewUrlParser: true, useUnifiedTopology: true })

const userSchema = new mongoose.Schema({
  username: { type: String, required: true, unique: true },
  exercises: [{
    description: { type: String, required: true },
    duration: { type: Number, required: true },
    date: { type: String, required: true }
  }]
})

const User = mongoose.model('User', userSchema)

app.use(cors())
app.use(express.static('public'))
app.use(express.urlencoded({ extended: true }))
app.use(express.json())

app.get('/', (req, res) => {
  res.sendFile(__dirname + '/views/index.html')
});

app.post('/api/users', async (req, res) => {
  try {
    const { username } = req.body
    if (!username) return res.status(400).json({ error: 'Username is required' })
    const user = new User({ username })
    await user.save()
    res.json({ username: user.username, _id: user._id })
  } catch (err) {
    if (err.code === 11000) return res.status(400).json({ error: 'Username already exists' })
    res.status(500).json({ error: 'Server error' })
  }
})

app.get('/api/users', async (req, res) => {
  try {
    const users = await User.find({}, 'username _id')
    res.json(users)
  } catch (err) {
    res.status(500).json({ error: 'Server error' })
  }
})

app.post('/api/users/:_id/exercises', async (req, res) => {
  try {
    const { _id } = req.params
    const { description, duration, date } = req.body
    if (!description || !duration) return res.status(400).json({ error: 'Description and duration are required' })
    const user = await User.findById(_id)
    if (!user) return res.status(404).json({ error: 'User not found' })
    const exerciseDate = date ? new Date(date) : new Date()
    if (isNaN(exerciseDate.getTime())) return res.status(400).json({ error: 'Invalid date' })
    user.exercises.push({
      description,
      duration: parseInt(duration),
      date: exerciseDate.toDateString()
    })
    await user.save()
    res.json({
      _id: user._id,
      username: user.username,
      date: exerciseDate.toDateString(),
      duration: parseInt(duration),
      description
    })
  } catch (err) {
    res.status(500).json({ error: 'Server error' })
  }
})

app.get('/api/users/:_id/logs', async (req, res) => {
  try {
    const { _id } = req.params
    const { from, to, limit } = req.query
    const user = await User.findById(_id)
    if (!user) return res.status(404).json({ error: 'User not found' })
    let log = user.exercises
    if (from) {
      const fromDate = new Date(from)
      if (!isNaN(fromDate.getTime())) log = log.filter(e => new Date(e.date) >= fromDate)
    }
    if (to) {
      const toDate = new Date(to)
      if (!isNaN(toDate.getTime())) log = log.filter(e => new Date(e.date) <= toDate)
    }
    if (limit) {
      const lim = parseInt(limit)
      if (!isNaN(lim)) log = log.slice(0, lim)
    }
    res.json({
      _id: user._id,
      username: user.username,
      count: user.exercises.length,
      log
    })
  } catch (err) {
    res.status(500).json({ error: 'Server error' })
  }
})

const listener = app.listen(process.env.PORT || 3000, () => {
  console.log('Your app is listening on port ' + listener.address().port)
})
