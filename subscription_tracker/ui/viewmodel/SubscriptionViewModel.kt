package com.example.subscriptiontracker.ui.viewmodel

import androidx.lifecycle.ViewModel
import androidx.lifecycle.ViewModelProvider
import androidx.lifecycle.asLiveData
import androidx.lifecycle.viewModelScope
import com.example.subscriptiontracker.data.model.Subscription
import com.example.subscriptiontracker.data.repository.SubscriptionRepository
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.launch

// Data class to hold the state that the UI will observe
data class SubscriptionUiState(
    val subscriptions: List<Subscription> = emptyList(),
    val totalMonthlyCost: Double = 0.0,
    val totalYearlyCost: Double = 0.0
)

class SubscriptionViewModel(private val repository: SubscriptionRepository) : ViewModel() {

    // StateFlow to hold the combined state (subscriptions + totals) for the UI
    val uiState: StateFlow<SubscriptionUiState> = repository.allSubscriptions
        .map { subscriptions ->
            // Calculate Totals whenever the list changes
            var monthlyTotal = 0.0
            var yearlyTotal = 0.0

            for (sub in subscriptions) {
                monthlyTotal += sub.monthlyCost
                if (sub.yearlyCost != null && sub.yearlyCost > 0) {
                    yearlyTotal += sub.yearlyCost!!
                }
            }

            SubscriptionUiState(
                subscriptions = subscriptions,
                totalMonthlyCost = monthlyTotal,
                totalYearlyCost = yearlyTotal
            )
        }
        // Convert the Flow into a StateFlow that persists across configuration changes
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), SubscriptionUiState())

    fun addSubscription(subscription: Subscription) = viewModelScope.launch {
        repository.insert(subscription)
    }

    // Function to handle updates/deletions (required for full modifiability)
    fun updateSubscription(subscription: Subscription) = viewModelScope.launch {
        repository.update(subscription)
    }
    
    fun deleteSubscription(subscription: Subscription) = viewModelScope.launch {
        repository.delete(subscription)
    }


    // Custom ViewModel Factory to inject the Repository dependency
    class Factory(private val repository: SubscriptionRepository) : ViewModelProvider.Factory {
        override fun <T : ViewModel> create(modelClass: Class<T>): T {
            if (modelClass.isAssignableFrom(SubscriptionViewModel::class.java)) {
                @Suppress("UNCHECKED_CAST")
                return SubscriptionViewModel(repository) as T
            }
            throw IllegalArgumentException("Unknown ViewModel class")
        }
    }
}