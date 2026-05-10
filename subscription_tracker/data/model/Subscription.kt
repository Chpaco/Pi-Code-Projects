package com.example.subscriptiontracker.data.model

import androidx.room.Entity
import androidx.room.PrimaryKey

@Entity(tableName = "subscriptions")
data class Subscription(
    @PrimaryKey(autoGenerate = true)
    val id: Int = 0,
    val name: String,
    val monthlyCost: Double,
    // Yearly cost is nullable since some subscriptions might only be billed monthly.
    val yearlyCost: Double? = null
)