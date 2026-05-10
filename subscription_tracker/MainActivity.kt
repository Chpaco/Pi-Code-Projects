package com.example.subscriptiontracker

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.lifecycle.ViewModelProvider
import com.example.subscriptiontracker.data.AppDatabase
import com.example.subscriptiontracker.data.repository.SubscriptionRepository
import com.example.subscriptiontracker.ui.screen.SubscriptionScreen
import com.example.subscriptiontracker.ui.theme.SubscriptionTrackerTheme
import com.example.subscriptiontracker.ui.viewmodel.SubscriptionViewModel

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        // 1. Initialize Database and Repository (Manual setup for simulation)
        val database = AppDatabase.getDatabase(applicationContext)
        val repository = SubscriptionRepository(database.subscriptionDao())

        // 2. Get the ViewModel using our custom factory
        val viewModel: SubscriptionViewModel by viewModels {
            SubscriptionViewModel.Factory(repository)
        }

        setContent {
            SubscriptionTrackerTheme {
                // The entry point for the entire UI is SubscriptionScreen, passing the configured ViewModel
                SubscriptionScreen(viewModel = viewModel)
            }
        }
    }
}

// Extension function to provide a singleton database instance safely
fun AppDatabase.Companion.getDatabase(context: android.content.Context): AppDatabase {
    return androidx.room.Room.databaseBuilder(
        context.applicationContext,
        AppDatabase::class.java, 
        "subscription_database"
    ).build()
}