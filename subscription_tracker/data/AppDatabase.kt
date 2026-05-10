package com.example.subscriptiontracker.data

import androidx.room.Database
import androidx.room.RoomDatabase
import com.example.subscriptiontracker.data.dao.SubscriptionDao
import com.example.subscriptiontracker.data.model.Subscription

@Database(entities = [Subscription::class], version = 1, exportSchema = false)
abstract class AppDatabase : RoomDatabase() {

    abstract fun subscriptionDao(): SubscriptionDao

    // Singleton pattern implementation (simplified for this exercise, usually handled by Hilt/Koin in production)
}